# May a GET Change Something?
easy | Backend, HTTP
A link in an email ends a subscription with a GET request. What can go wrong?
+ Programs that check links in emails end it, too
- GET requests can't have any parameters
- The server can't know which user it is
- Emails can't contain links to an API
> GET is *safe*: whoever sends it may assume that nothing changes. So mail scanners, browsers and search engines open links on their own. The link should open a page with a button, which sends a POST.

# Send It Again
easy | Backend, HTTP
A request got no answer. Which one can a program repeat without thinking?
+ PUT with the whole document
- POST that adds an order
- POST that charges a card
- PATCH that adds 1 to a counter
> PUT is *idempotent*: the document is the same after one or three of them. The others do something each time. If they have to be repeated, they need a key by which the server knows them again.

# 401 or 403?
easy | Backend, HTTP, Security
Bo is logged in and opens the page for admins. Which status fits?
+ 403
- 401
- 400
- 500
> 401 means "I don't know who you are", so logging in could help. Here, the server knows Bo, and the answer stays no.

# Too Late to Say No
medium | Backend, HTTP
An order was stored and the answer is ready, but the email to the customer fails. What should the request answer?
+ 201, and the email is tried again later
- 500, because something failed
- 201, and the email is forgotten
- 400, because the address may be wrong
> The order exists. An error would make the customer order again. What isn't needed for the answer belongs in a queue, which tries again.

# What Does 202 Say?
easy | Backend, HTTP
An API answers 202 to a request for a video to be converted. What do you know?
+ It was accepted, and isn't done yet
- It is done
- The same video was converted before
- Another server has done it
> 202 is for work that goes on after the answer. It should come with an address where the state can be read.

# Which Status for a Busy Server?
medium | Backend, HTTP
A server has too much to do and can't take a request right now. What is the best answer?
+ 503 with Retry-After
- 500
- 404
- 200 with an error in the body
> 503 says that it is for a while, and `Retry-After` says how long. A 200 would be taken for a success by every cache, monitor and client library.

# 502 and 504
medium | Backend, HTTP
A gateway answers 504. What has happened?
+ The server behind it didn't answer in time
- The server behind it sent something that isn't HTTP
- The client sent too many requests
- The gateway itself has crashed
> 502 is a bad answer from behind, 504 is none in time. So the work may still have been done, and a POST isn't safe to repeat.

# Who May Keep This?
medium | Backend, HTTP, Caching
A page with the balance of an account is answered with `Cache-Control: public, max-age=300`. What can happen?
+ A shared cache shows it to somebody else
- The browser asks again for each visit
- The balance is always right
- Nobody can store it, since it needs a login
> `public` allows caches between server and browser to store it, and to give it to the next person who asks. Personal pages need `private`, and secrets `no-store`.

# No-Cache
medium | Backend, HTTP, Caching
What does `Cache-Control: no-cache` mean?
+ It may be stored, but has to be checked before each use
- It may not be stored anywhere
- It may be stored, but only in the browser
- It may be stored for one request
> The name misleads. Together with an `ETag`, the check often ends with a short 304. What may not be stored at all needs `no-store`.

# A File That Never Changes
medium | Backend, Caching
A page loads `app.js`, which users should get from their own cache, but each release has to arrive at once. What works best?
+ Put a hash of the content in the name, and cache it for a year
- Cache `app.js` for a minute
- Cache `app.js` for a year, and ask users to empty their cache
- Don't cache it
> A new release has a new name, so it can't be mixed up with the old one. Only the small page that names the file is checked each time.

# The Connection Is New Each Time
medium | Backend, Performance
A service calls another one in the same city 100 times a second, and opens a new HTTPS connection for each call. What does that cost?
+ More round trips before each request
- Nothing, since connections are free
- Only memory on the other side
- More bytes in each of the answers
> TCP and TLS each need a round trip before the first byte of the request. Keep connections open and use them again, which most clients do if you share one of them.

# HTTP/2 in One Sentence
medium | Backend, HTTP
What does HTTP/2 bring for a page with 80 small files?
+ Many requests at once over one connection
- Files without any encryption
- Answers before the browser has asked, in every case
- A cache that all users share
> With HTTP/1.1, a connection carries one request after the other, and browsers open about six. HTTP/2 mixes many *streams* in one.

# A New Field
medium | Backend, API Design
Which change to the answer of a public API is safe without a new version?
+ Add a field
- Rename a field
- Turn a number into a text
- Leave out a field that is empty
> Clients that read JSON well ignore what they don't know. All others can break somebody who relied on them.

# Money in an API
easy | Backend, API Design
How should an API send the amount of 19.99 euros?
+ As 1999 cents, with the currency
- As the number 19.99, with the currency
- As "19,99 €"
- As the number 20
> Many languages read 19.99 as a binary fraction, and sums are off by a cent. Whole cents, or a text with digits, are exact. Without the currency, the number means nothing.

# What Time Is It?
easy | Backend, API Design
How should an API send the moment when an order was placed?
+ 2027-03-01T14:05:00Z
- 01/03/2027 14:05
- 14:05, 1 March
- 2027-03-01 14:05, in the time of the server
> ISO 8601 with a zone is clear everywhere. `01/03` is January to some and March to others, and the time of a server changes when it moves.

# Number 10,481
medium | Backend, API Design, Security
Orders have the addresses `/orders/10480` and `/orders/10481`. What do the numbers tell, even if nobody else can open them?
+ How many orders there are
- What was ordered most often
- Who has ordered
- Nothing at all
> Whoever orders on two days knows how many orders came in between. Random ids such as a UUID hide that. But they are no protection: the server still has to check who asks.

# A Hundred Requests for One Screen
medium | Backend, API Design
An app loads a list of 100 orders, and then the customer of each with a request of its own. What helps most?
+ Let the list bring the customers along
- Send the 100 requests twice as fast
- Use shorter field names
- Use POST instead of GET
> This is the N+1 problem, over the network. An option such as `?include=customer`, or one request for many ids, turns 101 requests into one or two.

# When GraphQL?
medium | Backend, API Design
What is the strongest reason for GraphQL instead of REST?
+ Many different screens need different parts of the same data
- It is faster for every request
- It needs no checks for who may see what, unlike REST
- Caches in browsers work better with it
> Clients ask for exactly the fields that they need. In return, caching by address is lost, and the server has to limit how deep and expensive a question may be.

# What gRPC Is Good At
medium | Backend, API Design
Two services inside a company exchange many small messages. What speaks for gRPC?
+ Small binary messages, and types that both sides share
- Any browser can call it directly, without a library
- Messages are easy to read for people
- It needs no connection
> The messages are described in a file, from which code for both sides is made. For browsers and the public, JSON over HTTP is still simpler.

# Push It to the Browser
medium | Backend, API Design
A page shows the progress of a job, which the server sends as it goes. The browser sends nothing. What is the simplest that fits?
+ Server-Sent Events
- WebSocket
- A new request every 10 ms
- An email
> They are an ordinary HTTP answer that doesn't end, and browsers connect again on their own. WebSockets go both ways, which a chat or a game needs, and this doesn't.

# Where Do Passwords Go?
easy | Backend, Security
How should a server store passwords?
+ As a slow hash with a salt, such as Argon2id or bcrypt
- Encrypted, with the key next to them
- As SHA-256
- As they are, in a table only admins can read
> SHA-256 is made to be fast, so a graphics card tries billions a second. What can be decrypted will be, by whoever finds the key.

# What the Salt Does
medium | Backend, Security
Each password gets its own random salt, which is stored next to the hash. What is it good for?
+ The same password has a different hash for each user
- It keeps the hash secret
- It makes the hash shorter
- It lets the server read the password again
> Without it, one big table of known hashes would fit all users. The salt isn't a secret. Somebody who tries passwords has to start again for each user.

# The Cookie That JavaScript Can't See
medium | Backend, Security
What does `HttpOnly` on a session cookie prevent?
+ A script that got into the page reads it
- It is sent over a connection without encryption
- Another site causes a request with it
- It is stored on the disk
> That is about cross-site scripting. `Secure` is for the connection, and `SameSite` for requests from other sites. A session needs all three.

# The Other Tab
medium | Backend, Security
You are logged in at your bank. A page in another tab sends a form to the bank, and your browser adds your cookie. What is this called?
+ Cross-site request forgery
- Cross-site scripting
- SQL injection
- Clickjacking
> The bank sees a request with a valid session. `SameSite` cookies or a secret token in the form stop it. An API that wants the token in a header isn't open to this, since other sites can't set it.

# What CORS Doesn't Do
hard | Backend, Security
An API allows only `https://shop.example` by CORS. Who can still call it?
+ Any program that isn't a browser
- No one else
- Only programs on the same server
- Only browsers of customers
> CORS tells *browsers* which pages may read an answer. A script with `curl` doesn't care. It protects users, and not the API, which needs a login of its own.

# A Token Can't Be Taken Back
hard | Backend, Security, Authentication
A server checks JSON Web Tokens only by their signature. A laptop is stolen. What is the problem?
+ Its token works until it ends
- Its token can be changed by the thief
- All other tokens have to be changed
- There is none, the thief needs the password
> Nobody is asked whether the token is still wanted. So let them end after minutes, with a refresh token that the server can delete. Or keep sessions on the server.

# Inside a Token
medium | Backend, Security, Authentication
What must not be in the payload of a signed JSON Web Token?
+ A secret that the user shouldn't read
- The id of the user
- The time when it ends
- The name of the service it is for
> It is only encoded in Base64, and everybody who has it can read it. The signature prevents changes, and doesn't hide anything.

# Log In With Another Site
medium | Backend, Security, Authentication
What does your server get at the end of "Sign in with Google"?
+ A signed statement of who the user is
- The user's password at Google
- A cookie of Google
- The right to read all their email
> With OpenID Connect, this is the ID token. Your server checks its signature and that it was made for your app. Other rights would have to be asked for by name, as *scopes*.

# Why PKCE?
hard | Backend, Security, Authentication
An app on a phone uses OAuth with PKCE. What does this protect against?
+ Another app catches the code and uses it
- The user chooses a weak password
- The server of the app is down
- The token is used after it has ended
> The app sends a hash of a random secret first, and the secret itself with the code. Whoever only catches the code doesn't have it.

# The Server That Fetches Pictures
hard | Backend, Security
Users can give the address of a picture, which the server loads. Somebody enters `http://169.254.169.254/`. What are they after?
+ The server's own keys at the cloud provider
- The pictures of other users
- The password of the database, from its table
- A faster connection
> This address is only reachable from inside, and can hand out credentials of the machine. That is *server-side request forgery*. Check where an address really leads, allow no private ones, and don't follow redirects blindly.

# A Secret in Git
easy | Backend, Security
A key for an API was pushed to a public repository and removed in the next commit. What has to be done?
+ Make a new key, and end the old one
- Nothing, it is removed
- Make the repository private
- Delete the branch
> It is still in the history, and programs look for keys within seconds. Once it was public, it is known.

# An Index on What?
medium | Backend, Databases
`WHERE customer_id = 7 ORDER BY created_at DESC LIMIT 10` is slow. Which index helps most?
+ (customer_id, created_at)
- (created_at, customer_id)
- (created_at)
- One on each column
> The rows of this customer are next to each other, and already in order, so 10 are read. First what is compared with `=`, then what is sorted.

# Why Not Index Everything?
easy | Backend, Databases
What does another index cost?
+ Every write has to change it, too
- Every read gets slower
- Rows can't be deleted any more
- The table has to fit into memory
> It also takes space. So add one for a query that needs it, and remove those that no query uses.

# The Index Isn't Used
medium | Backend, Databases
There is an index on `email`, but `WHERE lower(email) = 'ada@example.com'` reads the whole table. Why?
+ The index has emails, and not their small letters
- An index can only have numbers, and not texts
- The address is too long
- `lower` is too slow
> Once a function is around a column, its index doesn't fit. Add one on `lower(email)`, or store it in small letters.

# Page 50,000
medium | Backend, Databases
`ORDER BY id LIMIT 20 OFFSET 1000000` is slow, even with an index. Why?
+ A million entries are read and thrown away
- `LIMIT` reads the whole table first
- `ORDER BY` can't use an index
- 20 rows are too many
> Go on from the last one that was seen instead: `WHERE id > 1000020 ORDER BY id LIMIT 20` jumps there. In return, nobody can jump to page 50,000.

# Read It, Change It, Lose It
medium | Backend, Databases, Transactions
Two requests read a counter of 5, and both write 6. Which single statement avoids this?
+ UPDATE counters SET n = n + 1 WHERE id = 1
- UPDATE counters SET n = 6 WHERE id = 1
- SELECT n FROM counters WHERE id = 1
- INSERT INTO counters VALUES (1, 6)
> This is a *lost update*. The database locks the row, and the second one adds to what the first has written. If the calculation has to be in the program, use `SELECT … FOR UPDATE` or a version number.

# Each Waits for the Other
medium | Backend, Databases, Transactions
Two transactions both change accounts 1 and 2, in a different order, and stop. What prevents it?
+ Always change the smaller id first
- Use more connections
- Make the transactions longer
- Add an index on the balance
> This is a *deadlock*. With the same order everywhere, nobody waits in a circle. Databases notice it and end one of them, so be ready to try again.

# Read Committed
hard | Backend, Databases, Transactions
In PostgreSQL's default isolation level, a transaction runs the same SELECT twice. What can happen?
+ The second finds changes that others have committed
- The second finds changes that weren't committed
- Both always find the same
- The second waits for all others
> Each statement sees what was committed when it began. Who needs the same view for the whole transaction chooses `REPEATABLE READ`.

# An Email in a Transaction
medium | Backend, Databases, Transactions
Inside a transaction, an order is stored, and then a payment service is called, which takes 3 seconds. What is the worst about it?
+ Locks and a connection are held all the time
- The transaction can't be undone in the database
- The payment service sees the order
- SQL is not allowed for 3 seconds
> With many customers, all connections wait for somebody else's server. And a rollback doesn't undo the payment. Keep transactions short: store, commit, call, store the result.

# How Many Connections?
hard | Backend, Databases, Performance
A database with 8 processors is slow with 50 connections. Somebody raises the number to 500. What most likely happens?
+ It gets slower
- It gets ten times as fast
- Nothing changes
- It gets faster only for writes
> 8 processors do 8 things at a time. More at once means more switching and waiting for locks. A short queue in front, such as a pool of 20, is often faster.

# The Copy Is a Bit Behind
medium | Backend, Databases
A user changes their name, and the next page shows the old one. Reads go to a replica. What is a good fix?
+ Read from the primary for a short while after a write
- Add more replicas
- Write to the replica, too
- Wait 10 seconds before each page is shown
> The replica follows with a delay. Most readers don't notice. Who has just changed something does, and wants to *read their own writes*.

# Rename a Column
hard | Backend, Databases
A column has to be renamed, while old and new versions of the program run at the same time. What is the first step?
+ Add the new column, and write both
- Rename it, and release quickly
- Delete the old column
- Stop all servers
> Then fill old rows, read the new one, stop writing the old one, and delete it last. *Expand and contract*: each step works with the version before and after.

# A Table With 100 Million Rows
medium | Backend, Databases
An index is added to a large table in PostgreSQL, and all writes stop for minutes. What would have helped?
+ CREATE INDEX CONCURRENTLY
- A transaction around it
- A smaller name for the index
- A replica
> The usual way blocks writes until it is finished. This one takes longer, but lets them go on. It can't run inside a transaction.

# Cache or Database First?
medium | Backend, Caching
With *cache-aside*, a price changes. What should the program do?
+ Change the database, then delete the entry in the cache
- Change the cache, then the database
- Change only the cache
- Delete the entry, then change the database
> If the entry is deleted first, another request can read the old price and put it back. A short lifetime is still needed for the rare case that remains.

# Everything Runs Out at Midnight
medium | Backend, Caching
A job fills a cache with 100,000 entries, all of which last one hour. An hour later, the database is overloaded. What helps?
+ Make each lifetime a bit random
- Make all of them last two hours
- Fill the cache twice
- Delete all at once by hand
> They all end at the same moment, and all requests go to the database. With 50 to 70 minutes, this is spread out.

# What Redis Forgets
medium | Backend, Caching
Redis is full and uses `allkeys-lru`. What happens at the next write?
+ A key that wasn't used for long is removed
- The write is refused, with an error
- The oldest key is removed
- All keys are removed
> That is right for a cache. For a queue or sessions in the same Redis, it loses data without a word. Those need `noeviction`, and best a Redis of their own.

# A Lock in Redis
hard | Backend, Caching, Concurrency
A program takes a lock with a lifetime of 10 seconds, and works for 15. What can happen?
+ Two programs do the work at the same time
- The lock is never released
- The work is stopped after 10 seconds
- Redis waits for the program
> After 10 seconds, somebody else gets it. And at the end, the first one may delete the lock of the second, so store a random value in it and check that first. What really has to be safe checks a growing number when it writes.

# The Job That Kills Every Worker
medium | Backend, Queues
One message makes each worker crash, and the queue gives it to the next one each time. What is missing?
+ After a few attempts, it goes to a queue of its own
- More workers, so that one of them survives
- A longer time before it is given out again
- A faster queue, so that the others don't wait
> This is a *poison message*. In a *dead letter queue*, it blocks nobody, and a person can look at it. Somebody has to be told when there is something in there, or it is only a quieter way to lose data.

# Queue or Topic?
medium | Backend, Queues
An order has to reach three services: stock, invoices and statistics. Each needs every order. What fits?
+ A topic, which each service reads at its own pace
- One queue, from which all three take messages
- Three requests, one after the other, before the answer
- A table that each of them empties
> In one queue, each message goes to only one of the three. With a topic, or a queue for each service, a fourth one can be added without changing who sends. Requests would make the order fail when statistics are down.

# More Workers, No Faster
hard | Backend, Queues
A Kafka topic has 4 partitions. A group goes from 4 to 8 consumers. What happens?
+ Four of them have nothing to do
- It is twice as fast
- Each message is handled twice
- Kafka adds 4 partitions
> Within a group, each partition has one consumer. So the number of partitions is the limit, and is worth choosing with room to grow.

# The Queue Grows
medium | Backend, Queues
A queue gets 100 jobs a second. A worker does 8 a second. How many workers keep it from growing?
= 13 workers
> 100 / 8 = 12.5, so 12 are too few by a little, and the queue grows for ever. In practice, have more: with exactly as many as needed, it never gets shorter after a busy hour.

# A Timeout Is Missing
medium | Backend, Resilience
A service calls another without a timeout. That one hangs. What happens to the first?
+ All its threads wait, and it hangs, too
- It gets an error after a second or two
- It works as before
- Its memory is emptied
> A slow service takes down everything that waits for it. Every call over the network needs a timeout, and it should be shorter than that of your own caller.

# How Long Is Too Long?
medium | Backend, Resilience
A service usually answers in 50 ms, and in 400 ms for 1 of 1,000 requests. Which timeout fits best?
+ 500 ms
- 50 ms
- 100 ms
- 60 s
> Take it from the slow end of what is normal. With 50 ms, half of all good answers would be thrown away. With a minute, one bad server blocks everything.

# Live or Ready?
hard | Backend, Operations
In Kubernetes, the *liveness* check of a server asks the database. The database is down for a minute. What happens?
+ All servers are restarted, though they are fine
- No requests are sent to the servers
- The database is restarted
- Nothing
> A failed liveness check means "restart me". Whether the server can work right now belongs in *readiness*, which only takes it out of the traffic.

# SIGTERM
medium | Backend, Operations
A server gets SIGTERM, because a new version replaces it. What should it do?
+ Take no new requests, finish the open ones, then stop
- Stop at once, so that the new one can start
- Ignore it, since SIGKILL follows anyway
- Start again
> This is a *graceful shutdown*. After some time, SIGKILL follows, which can't be caught. So have an end for requests that take too long.

# 99 Percent
medium | Backend, Operations
A page calls 100 services at once. Each takes longer than a second for 1 of 100 requests. How often does the page take longer than a second?
+ For about 63 of 100 visits
- For 1 of 100 visits
- For about 10 of 100 visits
- For every visit
> All 100 are fast with a chance of 0.99^100, which is 0.37. So rare slowness isn't rare for those who use many services. That is why people watch the 99th percentile, and not the average.

# Find One Request Again
easy | Backend, Operations
A request goes through five services, and one of them fails. How do you find what belongs together in the logs?
+ Give it an id at the start, and log it everywhere
- Compare the times
- Look for the name of the user in each log
- Log only errors
> The id travels in a header such as `traceparent`. With the time and the parent of each step added, it becomes a *trace*.

# What Not to Log
easy | Backend, Operations, Security
Which line should not be in a log?
+ The header `Authorization` of each request
- The status of each answer, such as 404
- The time each request took
- The id of the user
> Whoever can read the logs could act as all users. Passwords, tokens and card numbers are removed before a line is written.

# One Service or Many?
medium | Backend, Architecture
Three people start a new product. Somebody suggests 12 microservices. What is the best argument against it?
+ Nobody knows yet where the borders are
- Microservices can't be tested
- One service can't have many users
- Each needs another language
> Moving a border inside one program is an afternoon. Between services, it means new APIs, moved data, and calls that can fail. Split when teams or load ask for it.

# Two Services, One Table
medium | Backend, Architecture
Two services write to the same table. What is the problem?
+ Neither can change the table without the other
- A table can only have one connection
- The database gets slower with each service
- SQL isn't allowed between services
> The table becomes an API that nobody has written down. One service should own it, and the other asks.

# One Slow Request Stops All
medium | Backend, Performance
A server in Node.js parses a file of 200 MB with `JSON.parse`. All other requests wait. Why?
+ All JavaScript of a process runs in one thread
- The disk is busy with the file
- Node.js answers requests only in order
- The other requests wait for the same file
> Waiting for a disk or a network doesn't block the *event loop*, but calculating does. Move such work to a worker thread or a queue, or read the file in pieces.

# Threads or an Event Loop?
hard | Backend, Performance
A server keeps 20,000 connections open, which are quiet most of the time. What speaks for an event loop?
+ A quiet connection costs little memory
- It calculates faster than threads
- It uses all processors on its own
- It needs no memory for connections
> With a thread for each connection, most threads only wait, and each has a stack. An event loop keeps a small record instead. Light threads, as in Go or newer versions of Java, reach the same.

# Hundreds in CLOSE_WAIT
hard | Backend, Operations
A server has more and more connections in the state CLOSE_WAIT, until it can't open new ones. What is most likely?
+ Its program doesn't close them after the other side did
- The other side never ends its connections
- The network loses packets
- Its firewall is too strict
> The other side has said goodbye, and the system waits for the program to do so, too. Look for an error path that forgets to close. TIME_WAIT is different: it is normal, and ends on its own.

# Send a File of 5 GB
medium | Backend, Performance
A server with 1 GB of memory has to send a file of 5 GB. How?
+ Read a piece, send it, and then read the next
- Read it, and send it at once
- Compress it in memory first
- It needs a larger server
> This is *streaming*. It also has to slow down the reading when the client is slow, or the pieces pile up in memory. Libraries call that *backpressure*.

# Logged Out Now and Then
medium | Backend, Architecture
Since there are three servers behind a load balancer, users seem to be logged out at random. What is the cause?
+ Each server keeps the sessions in its own memory
- The load balancer deletes cookies after a while
- Three servers are too many for one database
- The password was changed
> Two of three requests reach a server that doesn't know the session. Keep sessions in a place that all share, such as Redis. To send each user to the same server only hides it until that one restarts.

# The Busiest Server
hard | Backend, Architecture
Some requests take 10 ms, others 10 seconds. A load balancer gives each server the next request in turn. What fits better?
+ Give it to the server with the fewest open requests
- Give it to a server by the address of the client
- Give all to the first server until it is full
- Give it to two servers each time
> In turn, one server can get several slow ones by chance, while another has nothing to do. Counting open requests shows who is really busy.

# Split by What?
hard | Backend, Databases, Architecture
Messages of a chat are split over 10 databases. Pages always show one conversation. What decides where a message goes?
+ The id of its conversation
- The day it was sent
- The id of who sent it
- Chance
> One page then asks one database. By day, all new messages would go to the same one. By sender, each page would have to ask several and put the messages in order.

# A Little More Memory Each Hour
medium | Backend, Operations
A server needs 50 MB more each hour, until it is restarted. What is the first suspect?
+ A map that only grows, such as a cache without a limit
- Too many users at the same time
- A garbage collector that is switched off
- Too little memory in the machine
> With more users, memory goes up and down again. Compare two snapshots of the heap, an hour apart, and see which objects have become more.
