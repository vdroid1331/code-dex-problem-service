# Design a News Feed
medium | Databases, Caching
from: news-feed, instagram

Design the feed of a social network: users post, follow others, and see the posts of those they follow, newest first.

- 200 million people use it each day. Each opens the feed 5 times a day.
- They write 100 million posts a day. An average user has 200 followers, and a few have 50 million.
- The feed opens in less than 500 ms. A new post may take some seconds to appear.

Likes and comments aren't needed.

## Estimates
How many feeds are opened per second on average? | 2e8 * 5 / 1e5 | per second
Each new post is written into the feed of each follower. How many entries is that per second? | 1e8 * 200 / 1e5 | per second
You keep 500 post IDs of 8 bytes for each of the 200 million users. How much memory is that? | 2e8 * 500 * 8 / 1e9 | GB

## Checklist
- Compares collecting posts when a feed is opened with preparing feeds when something is posted
- Has another way for users with millions of followers
- Stores only IDs in the prepared feeds, and the posts once
- Writes the feeds in the background, so that posting is fast
- Loads page after page with the last ID seen, not with a page number
- Keeps photos and videos out of the database, and delivers them from a CDN
- Says what happens when somebody deletes a post or stops following
- Spends nothing on feeds of users who haven't been here for weeks

## Answer
### Requirements
Post, follow, read a feed by time. Reading is what everybody does, so it has to be fast and always there. Nobody notices if a post arrives 5 seconds late.

### Estimates
- 200 million × 5 / 100,000 = 10,000 feeds per second, perhaps 30,000 at the peak
- 100 million × 200 / 100,000 = 200,000 entries per second
- 200 million × 500 × 8 bytes = 800 GB, which some tens of servers hold in memory

### API
- `POST /posts` with `{ text, mediaIds }`
- `PUT /users/{id}/follow` and `DELETE /users/{id}/follow`
- `GET /feed?before={postId}&limit=20`

### Data
- `posts(id, authorId, text, media, createdAt)`, split by author
- `follows(followerId, followedId)`, and the same the other way round, since we need both directions
- In Redis: `feed:{userId}`, a sorted set of post IDs

### Drawing
```mermaid
flowchart TD
  U[App] --> G[Gateway]
  G --> P[Posts]
  G --> F[Feeds]
  P --> D[(Posts)]
  P --> Q[[Queue]]
  Q --> W[Workers]
  W --> S[(Follows)]
  W --> R[(Prepared feeds)]
  F --> R
  F --> D
```

### Deep dives
**Prepare the feeds.** If we collected the posts of 200 people each time somebody opens the feed, we would ask many parts of the database, 10,000 times per second. So a worker adds the ID of each new post to the feeds of all followers. Opening a feed is then one read, and a second one for the posts themselves, which are mostly in a cache.

**Somebody with 50 million followers.** One post would mean 50 million entries. For users with more than 100,000 followers, we don't do that. When a feed is opened, we add the newest posts of the few such people that the reader follows. They are the same for everybody, so they are in a cache.

**Changes.** A deleted post stays in the feeds as an ID, and is left out when we look up the posts. After following somebody, a worker adds their last posts.

### Trade-offs
- **Preparing** costs memory and much work for posts that nobody reads. So we only do it for users who were here in the last 30 days, and make the feed of the others when they come back.
- **By time or by interest?** By time is simple. Ranking needs a step between the prepared feed and the reader, which scores a few hundred candidates.
- **Ten times as big?** Feeds are split by user, so more servers are enough. The queue grows first, and posts arrive later, which is the right thing to give up.

=====
# Design a Photo Sharing App
medium | Storage, Caching
from: instagram, numbers:photo-sharing

Design an app such as Instagram. Users upload photos with a text, and see those of the people they follow.

- 100 million people use it each day. They upload 50 million photos a day, and each looks at 100.
- A photo has 2 MB. Smaller versions need another 0.5 MB, and are about 200 KB each when they are shown.
- Uploads also work with a bad connection. Photos appear in less than 500 ms, everywhere in the world.

Concentrate on uploading, storing and delivering. The feed itself is another question.

## Estimates
How much new storage do photos need per day, without copies? | 5e7 * 2.5e6 / 1e12 | TB
How many photos are looked at per second on average? | 1e8 * 100 / 1e5 | per second
How much traffic is that, in gigabits per second? | 1e8 * 100 / 1e5 * 2e5 * 8 / 1e9 | Gbps

## Checklist
- Keeps photos in an object store and only facts about them in a database
- Lets the app upload straight to the store, with an address that is valid for a short time
- Goes on with an upload that stopped half-way
- Makes smaller versions in the background, and says what users see until then
- Delivers photos through a CDN
- Checks that a file is a photo, and removes the place where it was taken
- Says how private photos stay private although they are on a CDN
- Moves old photos to cheaper storage

## Answer
### Requirements
Upload, process, show. A photo that was uploaded may never be lost. Looking at photos has to be fast, and matters a hundred times as often.

### Estimates
- 50 million × 2.5 MB = 125 TB per day, about 46 PB per year
- 100 million × 100 / 100,000 = 100,000 photos per second
- × 200 KB × 8 = 160 Gbps

No database and no service of ours should ever touch these bytes.

### API
- `POST /photos` with `{ text, size, type }` returns an ID and an address to upload to
- `PUT {that address}` goes straight to the object store
- `GET /photos/{id}` returns the text and the addresses of all sizes

### Data
- `photos(id, userId, text, status, createdAt)`, split by user. The status is `uploading`, `processing`, `ready` or `refused`.
- In the object store: `{photoId}/{size}.webp`. Files never change, so they can be cached forever.

### Drawing
```mermaid
flowchart TD
  A[App] --> P[Photo service]
  P --> D[(Facts)]
  A -- upload --> O[(Object store)]
  O -. file arrived .-> Q[[Queue]]
  Q --> W[Workers]
  W -- smaller versions --> O
  W --> D
  A -- look --> C[CDN]
  C --> O
```

### Deep dives
**Uploading.** The service signs an address that allows one file of this size and type, for 10 minutes. The app sends parts of 1 MB. After a break, it asks which ones have arrived, and sends the rest. So our servers only see small requests.

**Processing.** The store reports the new file. A worker checks that it really is a photo, removes the place from its data, makes three sizes and sets the status to `ready`. If it fails half-way, the message comes back, and doing it again gives the same files. Until then, only the author sees the photo, from their own phone.

**Delivering.** The CDN has copies close to the users. Most requests are for photos of the last days, so more than 90% never reach our store. Private photos get addresses with a signature that ends after an hour.

### Trade-offs
- **Make all sizes now, or when they are needed?** Now is simpler and always fast. When needed saves space for the many photos that nobody opens again.
- **Cost.** After some months, the 2 MB original moves to cheap, slow storage, and the small versions stay.
- **Deleting** has to reach the store, all sizes and the CDN. It goes through the queue as well, and only counts as done once all three have confirmed.

=====
# Design a Chat App
hard | Real Time, Databases
from: messenger, messenger-group

Design an app such as WhatsApp: messages between two people and in groups, on phones.

- 1 billion people use it each day, and each sends 100 messages of about 1 KB.
- Groups have at most 1,000 members.
- A message arrives within half a second if the other person is online, and later if not. None may be lost.
- People see whether a message has arrived, and who is online.

Calls aren't needed.

## Estimates
How many messages are sent per second on average? | 1e9 * 100 / 1e5 / 1e6 | million per second
How much text is that per day? | 1e9 * 100 * 1e3 / 1e12 | TB
500 million phones are connected at once, and one server holds 100,000 connections. How many servers is that? | 5e8 / 1e5 | servers

## Checklist
- Uses a connection that stays open, and says why asking again and again is worse
- Knows which server holds the connection of a user
- Saves a message before it confirms it to the sender
- Keeps messages for people who are offline, and sends them when they are back
- Gives each message an ID from the phone, so that sending twice does no harm
- Says how the order within a chat comes about
- Says how messages reach all members of a group
- Sends photos past the chat servers
- Says what a server that fails means for its connections

## Answer
### Requirements
Send, receive, catch up after a break, groups, who is online. Losing a message is the worst that can happen. Seeing "online" a few seconds too long is harmless.

### Estimates
- 1 billion × 100 / 100,000 = 1 million messages per second
- × 1 KB = 100 TB per day
- 500 million / 100,000 = 5,000 servers that only hold connections

We delete messages from the servers once they have arrived, so that we don't keep 100 TB more each day.

### API
Over a WebSocket, in both directions:
- `send { id, chatId, text }`, and `saved { id, number }` as the answer
- `message { chatId, number, from, text }`, and `arrived { chatId, number }` as the answer
- `GET /inbox` after a break

### Data
- `inbox(userId, chatId, number, message)`: what has not arrived yet. A store such as Cassandra, split by user, since it takes many writes.
- `members(chatId, userId)` in SQL
- In Redis: `connection:{userId}` with the name of the server. It ends by itself if the phone is silent.

### Drawing
```mermaid
flowchart TD
  A[Phone of Ann] <--> S1[Chat server 1]
  B[Phone of Bob] <--> S2[Chat server 2]
  S1 --> M[Messages]
  M --> I[(Inbox)]
  M --> R[(Who is where)]
  M --> S2
  M --> P[Push]
  P -.-> B
  A -- photos --> O[(Object store)]
```

### Deep dives
**The way of a message.** Ann's phone gives it an ID and sends it. We write it into Bob's inbox, and only then Ann sees the first tick. We look up where Bob is connected and hand it to that server. His phone confirms, we delete it from the inbox, and Ann sees the second tick. If Bob is offline, a push message wakes his phone, which then fetches its inbox.

**Nothing twice, nothing missing.** If Ann hears no answer, her phone sends it again with the same ID, and we recognise it. Each chat counts its messages. So Bob's phone sees that 41 is missing between 40 and 42, and puts them in order.

**Groups.** A message goes into the inbox of each member. With at most 1,000 members, a queue and some workers do this.

**A server fails.** Its phones connect to others, after a short random time so that they don't all come at once. What they missed is in the inbox.

### Trade-offs
- **Keep messages?** Deleting them is private and cheap. But a new device then starts empty, unless another one sends it the history.
- **Who is online** causes more traffic than the messages. So we only tell it to people who have the chat open.
- **End-to-end encryption** fits well, since we only pass messages on. But then we can't search them or check them for spam.

=====
# Design Comments on Live Videos
medium | Real Time, Messaging
from: live-comments

While a live video runs, viewers write comments, and everybody who watches sees them at once.

- At the peak, 10 million people watch 100,000 live videos. The largest has 1 million viewers.
- 5,000 comments are written per second.
- A comment appears for the others within 200 ms. Who joins later can read the older ones.

## Estimates
One server holds 100,000 open connections. How many servers does the peak need? | 1e7 / 1e5 | servers
The largest video gets 50 comments per second. How many comments are delivered per second for this video alone? | 50 * 1e6 / 1e6 | million per second
A saved comment has 200 bytes. How much storage does a day need if the peak lasted all day? | 5000 * 200 * 1e5 / 1e9 | GB

## Checklist
- Notices that few people write and very many read
- Compares asking again and again, server-sent events and WebSockets
- Separates saving comments from delivering them
- Sends a comment only to servers with viewers of that video
- Has a way for a video with a million viewers
- Loads older comments page by page, without a gap to the live ones
- Says what happens after a lost connection
- Limits how much one person can write

## Answer
### Requirements
Write, see live, read earlier ones. It is fine if two viewers see two comments in another order, or if one is missing now and then in the largest videos. It isn't fine if everything stops.

### Estimates
- 10 million / 100,000 = 100 servers for connections
- 50 × 1 million = 50 million deliveries per second for one video
- 5,000 × 200 bytes × 100,000 = 100 GB per day

Saving is easy. Delivering is the whole problem.

### API
- `POST /videos/{id}/comments` with `{ text }`
- `GET /videos/{id}/comments?before={commentId}` for earlier ones
- `GET /videos/{id}/live` stays open and sends new comments as events

### Data
`comments(videoId, id, authorId, text)`, split by video and sorted by ID, in a store that takes many writes. The IDs begin with the time.

### Drawing
```mermaid
flowchart TD
  W[Writer] --> C[Comments]
  C --> D[(Comments)]
  C --> P[[Channel per video]]
  P --> S1[Live server 1]
  P --> S2[Live server 2]
  S1 --> A[Viewers]
  S2 --> B[Viewers]
```

### Deep dives
**Which connection?** Viewers read far more than they write, so one direction is enough: server-sent events. They are plain HTTP, and browsers connect again by themselves and say which event was the last. WebSockets also work, but we would pay for a direction that we don't use.

**Only where somebody watches.** When the first viewer of a video connects to a live server, the server subscribes to the channel of that video. When the last one leaves, it unsubscribes. So a comment goes to a few servers, and each passes it on from a list in its memory. The load balancer sends viewers of the same video to the same servers where it can, so that there are fewer subscriptions.

**A million viewers.** Nobody can read 50 comments per second. So the servers collect for 200 ms, send one packet, and leave some out. All viewers get the same packet, so it's made only once.

**No gap.** The app first connects to the live stream, then loads the older ones, and drops those that it has twice.

### Trade-offs
- **Redis or Kafka for the channels?** Redis forgets what nobody hears, which is fine, since everything is in the database. Kafka keeps it, but isn't made for subscriptions that change every second.
- **Asking every 2 seconds** is the simplest. With 10 million viewers, that's 5 million requests per second, mostly for nothing.
- **Ten times as many viewers?** More live servers. For the very largest videos, packets of one second could come from a CDN.

=====
# Design a Dating App
medium | Databases, Caching
from: tinder

Design an app such as Tinder. People see one profile after the other, swipe right for yes and left for no, and if both said yes, it's a match.

- 10 million people use it each day, and each swipes 100 times.
- They only see people who fit their wishes, are nearby, and haven't been shown before.
- The first profiles appear within 300 ms. No match may be missed, even if both swipe at the same moment.

## Estimates
How many swipes are there per second on average? | 1e7 * 100 / 1e5 | per second
A saved swipe has 50 bytes. How much storage does a year need? | 1e9 * 50 * 365 / 1e12 | TB
For each of the 10 million, 200 prepared IDs of 8 bytes wait in a cache. How much memory is that? | 1e7 * 200 * 8 / 1e9 | GB

## Checklist
- Notices that swipes are many small writes
- Makes sure that a match is found if both swipe at the same moment
- Finds people nearby with a suitable index
- Prepares the next profiles, before they are needed
- Never shows somebody again who was already swiped
- Updates the prepared profiles after changed wishes or a journey
- Tells both about a match, also the one whose app is closed
- Is careful with the exact place of a person

## Answer
### Requirements
Wishes, a stack of profiles, swipes, matches. Swipes have to be right. The stack may be some minutes old.

### Estimates
- 10 million × 100 / 100,000 = 10,000 swipes per second, perhaps 100,000 on a Sunday evening
- 1 billion × 50 bytes × 365 ≈ 18 TB per year
- 10 million × 200 × 8 bytes = 16 GB, so stacks fit in memory easily

### API
- `PUT /me/wishes` with age, gender and distance
- `GET /stack?limit=20`
- `POST /swipes` with `{ userId, yes }` returns whether it's a match

### Data
- `profiles(id, age, gender, wishes, place)` in SQL, and the same in a search index that knows places
- `swipes(pair, userId, yes, at)` in a store such as Cassandra. `pair` has both IDs, the smaller one first.
- `matches(userA, userB, at)`, where a pair can only be once

### Drawing
```mermaid
flowchart TD
  A[App] --> G[Gateway]
  G --> S[Swipes]
  G --> T[Stacks]
  S --> C[(Swipes)]
  S --> N[Push]
  T --> R[(Prepared stacks)]
  W[Workers] --> R
  W --> E[(Search index)]
  P[(Profiles)] -.-> E
```

### Deep dives
**Both swipe at once.** If each request first looks for the other swipe and then writes its own, both may find nothing. So both swipes of a pair go to the same place, which handles one after the other. In Redis, one script writes my swipe and reads the other one, in a single step. Then the second of the two always sees the first. Afterwards the swipe is saved for good, and a repeated match changes nothing because of the unique pair.

**The stack.** When it has fewer than 50 profiles left, a worker asks the index for people nearby who fit in both directions. It leaves out those that were swiped, and puts the rest in order. So the app never waits for a search.

**Already seen.** A Bloom filter for each user says in very little memory "certainly not seen" or "probably seen". Sometimes it hides somebody new, which nobody notices.

### Trade-offs
- **Old stacks.** Somebody may have moved on or deleted their profile. We check each profile when it is delivered, and throw the stack away if the wishes change or the phone is far from where the stack was made.
- **Places.** We store them rounded and only show a distance, never below 1 km. Otherwise three measurements would be enough to find somebody's home.
- **Ten times as big?** All swipes of a pair are together, so we split by pair. What stays hard is listing all swipes of one user, for which we need a second table.
