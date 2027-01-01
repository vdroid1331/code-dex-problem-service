# Design a Video Platform
hard | Storage, Messaging
from: youtube, numbers:video-streaming

Design a platform such as YouTube: people upload videos, and others watch them on any device.

- 1 million videos are uploaded each day, with 5 minutes on average. The largest have up to 256 GB.
- 100 million people watch for 60 minutes a day.
- In all qualities together, a minute of video needs 100 MB. Delivered, a stream has 5 Mbps on average.
- Videos start within 500 ms, and also play with a slow connection.

Recommendations and comments aren't needed.

## Estimates
How much new storage is needed per day? | 1e6 * 5 * 1e8 / 1e12 | TB
How many people watch at the same time on average? | 1e8 * 60 / 1440 / 1e6 | million
How much traffic do they cause? | 1e8 * 60 / 1440 * 5e6 / 1e12 | Tbps

## Checklist
- Uploads in parts, straight to an object store, and goes on after a break
- Makes several qualities in the background, in pieces and at the same time
- Explains how a player changes the quality while it plays
- Delivers through a CDN, and says what isn't worth keeping there
- Shows an uploader how far it is, and handles steps that fail
- Counts views without one database row that everybody changes
- Thinks about cost, such as videos that nobody watches
- Keeps the facts about a video apart from the video

## Answer
### Requirements
Upload, process, watch. Watching has to work always. A new video may take some minutes until it appears.

### Estimates
- 1 million × 5 minutes × 100 MB = 500 TB per day
- 100 million × 60 / 1,440 minutes ≈ 4.2 million at once
- × 5 Mbps ≈ 21 Tbps, and about twice that in the evening

The traffic is what matters. Only a CDN can deliver that.

### API
- `POST /videos` with `{ title, size }` returns an ID and addresses for the parts
- `PUT {address of a part}`, straight to the object store
- `GET /videos/{id}` returns the facts and the address of the playlist

### Data
- `videos(id, userId, title, status, playlist, length)`, in SQL or a document store
- In the object store: the original, and for each quality many pieces of 4 seconds, with a playlist that lists them

### Drawing
```mermaid
flowchart TD
  U[Uploader] --> V[Videos]
  V --> D[(Facts)]
  U -- parts --> O[(Object store)]
  O -. complete .-> Q[[Jobs]]
  Q --> W[Converters]
  W --> O
  W --> D
  P[Player] --> V
  P --> C[CDN]
  C --> O
```

### Deep dives
**Uploading 256 GB.** The browser sends parts of some megabytes, several at once. After a break, it asks which parts are there. At the end, the store puts them together and reports the file.

**Converting.** A first job cuts the original into pieces of some seconds. Then hundreds of converters work on them at the same time, each on one piece in one quality. A last job writes the playlist and sets the video to `ready`. So a long video doesn't take much longer than a short one. If a converter fails, only its piece is done again.

**Playing.** The player loads the playlist, begins with a low quality to start quickly, and measures how fast the pieces arrive. Before each piece, it decides which quality is next. This is called adaptive streaming, with formats such as HLS and DASH. Pieces are ordinary files, so any CDN can keep them.

**Counting views.** One row that thousands change per second would be too slow. Players send events to a queue, a job adds them up each minute, and the page shows the sum.

### Trade-offs
- **What belongs on the CDN?** Few videos get most of the views. The rest comes from our own store, a bit slower.
- **All qualities at once?** Most videos are hardly watched. We could make only two at first, and the others once a video becomes popular.
- **Long or short pieces?** Short ones adapt and start faster, but need more requests.

=====
# Design a File Sync Service
hard | Storage, Distributed Systems
from: dropbox

Design a service such as Dropbox. A folder is the same on all devices of a person. Who changes a file on the laptop finds it on the phone.

- 50 million people use it each day, on 3 devices each.
- Each changes 2 files a day. A file has 1 MB on average and at most 50 GB.
- Uploads go on after a break. Changes appear on the other devices within seconds.
- A file never arrives damaged, and nobody's work is silently overwritten.

## Estimates
How much new data arrives per day? | 5e7 * 2 * 1e6 / 1e12 | TB
How many changed files are that per second on average? | 5e7 * 2 / 1e5 | per second
A file is cut into parts of 4 MB. How many parts does one with 50 GB have? | 5e10 / 4e6 | parts

## Checklist
- Cuts files into parts, and only sends those that changed
- Names parts by their hash, and checks them after the transfer
- Separates the facts about files from their content
- Tells other devices about changes, and lets them ask for what they missed
- Makes a file visible only once all its parts are there
- Handles two devices that change the same file
- Keeps old versions
- Says when parts can be deleted

## Answer
### Requirements
Upload, download, sync, share nothing by mistake. Losing data is the worst. Some seconds until a change arrives are fine.

### Estimates
- 50 million × 2 × 1 MB = 100 TB per day
- 100 million / 100,000 = 1,000 files per second
- 50 GB / 4 MB = 12,500 parts

### API
- `POST /files/{id}/versions` with `{ basedOn, parts: [hash, ...] }` returns which parts are missing, and addresses for them
- `PUT {address}`, straight to the object store
- `POST /files/{id}/versions/{number}/done`
- `GET /changes?after={number}` returns what has changed since then

### Data
- `files(id, userId, path, currentVersion, isDeleted)`
- `versions(fileId, number, parts, size, deviceId, at)`
- `changes(userId, number, fileId, version)`, where `number` counts up for each person
- In the object store: each part under its hash

Files, versions and changes are in SQL, split by person, so that one transaction can change all three.

### Drawing
```mermaid
flowchart TD
  L[Laptop] --> F[Files]
  F --> D[(Files and changes)]
  L -- parts --> O[(Object store)]
  F --> N[Messages]
  N -. something is new .-> P[Phone]
  P --> F
  P -- parts --> O
```

### Deep dives
**Only what changed.** The device cuts a file into parts and calculates a hash of each. It sends the list, and we answer which ones we don't have. So after a small change to a large file, only one part travels. The same hash proves at the end that it arrived undamaged. If the cuts are always after 4 MB, one letter at the beginning moves all of them, so better cuts depend on the content.

**All or nothing.** A new version becomes the current one only when all parts are there. Until then, others see the old one.

**How do others hear about it?** Each device remembers the last number it has seen, and asks for everything after it. An open connection only says "there is something new". If that message is lost, nothing happens: the device also asks now and then, and when it starts.

**Two at once.** Each version says on which one it is based. If that isn't the current one any more, we don't overwrite it. The second one is saved as "report (copy of the phone)", and the person decides.

### Trade-offs
- **The same part for everybody?** If two people have the same film, we could store it once. But then an answer "I have that already" tells something about others. So we do it only within one account.
- **Large or small parts?** Small ones save traffic, but make longer lists and more requests. 4 MB is a good middle.
- **Deleting.** A part may belong to several versions. A job looks for parts that no version of the last 30 days uses, and removes those.

=====
# Design a Shared Document Editor
hard | Real Time, Distributed Systems
from: google-docs

Design an editor such as Google Docs. Several people write in the same document, and see the letters and cursors of the others right away.

- 100 million people use it each day. Up to 100 write in one document.
- At the peak, 1 million documents are open, with 2 people on average. Each sends 3 changes per second.
- A change reaches the others within 100 ms. In the end, all see the same text.
- Nothing that was saved gets lost, and each old version can be opened.

## Estimates
How many changes arrive per second at the peak? | 1e6 * 2 * 3 / 1e6 | million per second
A change has 100 bytes. How much is saved in an hour of peak? | 6e6 * 100 * 3600 / 1e12 | TB
100 people write in one document, 3 changes per second each, and each change goes to the other 99. How many messages per second is that? | 100 * 3 * 99 | per second

## Checklist
- Shows with an example why the last write can't simply win
- Explains operational transformation or CRDTs, and chooses one
- Brings all who edit a document to the same server, or says why it isn't needed
- Shows own letters at once, without waiting for the server
- Saves changes before it confirms them
- Makes snapshots, so that opening doesn't replay everything
- Treats cursors differently from text
- Handles a lost connection, and a server that fails

## Answer
### Requirements
Write together, see cursors, open old versions. For a moment, two people may see different texts. But it always has to end in the same one.

### Estimates
- 1 million × 2 × 3 = 6 million changes per second
- × 100 bytes × 3,600 ≈ 2.2 TB per hour
- 100 × 3 × 99 ≈ 30,000 messages per second for one full document, which one server can do

### API
- `POST /documents`, and `GET /documents/{id}` with the text and the number of its last change
- Over a WebSocket: `change { basedOn, insert or delete, position }`, and `cursor { position }`
- From the server: `change { number, ... }`, in the same order for everybody

### Data
- `documents(id, title, ownerId)` and who may read or write, in SQL
- `changes(documentId, number, change, userId)` in a store that takes many writes, such as Cassandra
- Snapshots in an object store: the whole text after change number 5,000

### Drawing
```mermaid
flowchart TD
  A[Ann] <--> G[Gateway]
  B[Bob] <--> G
  G <--> S[Server of this document]
  Z[(Which server)] -.-> G
  S --> C[(Changes)]
  J[Snapshots] --> C
  J --> O[(Object store)]
  S --> O
```

### Deep dives
**Why is it hard?** The text is `Hello!`. Ann inserts `, world` at position 5, and Bob deletes position 5, the `!`. If Bob's change arrives second, position 5 is now a comma. So his delete has to become position 12.

**Operational transformation.** One server gives all changes of a document an order. A change that was based on number 40 but arrives as 43 is adjusted to 41 and 42 first. The editor does the same with changes that it has made but that aren't confirmed yet. So own letters appear at once, and everybody ends with the same text.

**One server for each document.** A hash of its ID decides, and the gateway looks up who is responsible. If the server fails, another one takes over, loads the last snapshot and the changes since then, and the browsers connect again and send whatever wasn't confirmed. Each change has an ID, so none counts twice.

**Opening.** A job makes a snapshot every few thousand changes. Opening loads that and the few changes after it. Old versions work in the same way.

**Cursors** aren't saved. If one is lost, the next comes soon.

### Trade-offs
- **Transformation or CRDTs?** A CRDT gives each letter an ID of its own, so that changes fit together in any order. That needs no central server and works well offline, but takes more memory. With at most 100 people and a server in the middle, transformation is enough.
- **More than 100 readers** don't need to be at this server. They can get the changes from others, a second later.
- **Fewer messages.** Sending all letters of 50 ms together saves a lot, and nobody notices.

=====
# Design a Search Box That Completes Words
medium | Search, Caching
from: numbers:typeahead

While somebody types, the search box suggests the ten most popular searches that begin with these letters.

- There are 5 billion searches a day. During each, the box asks for suggestions 6 times.
- Suggestions appear within 100 ms.
- They follow what many people search for. New ones may take a day, but it would be nice if news appeared within an hour.
- Insults and private data must not appear.

## Estimates
How often is the box asked per second on average? | 5e9 * 6 / 1e5 / 1e3 | thousand per second
You store the ten best for each of 200 million beginnings, with 100 bytes for each beginning. How much memory is that? | 2e8 * 100 / 1e9 | GB
One server answers 100,000 requests per second, and the peak is twice the average. How many servers are needed at least? | 5e9 * 6 / 1e5 * 2 / 1e5 | servers

## Checklist
- Separates answering from collecting and counting
- Stores the ten best for each beginning, instead of searching for them each time
- Explains a trie or a table of beginnings, and its size
- Counts searches in the background, and only a part of them if that's enough
- Gives recent searches more weight
- Replaces the data without a break
- Sends fewer requests from the browser, and lets it remember answers
- Is close to the users, since the way there takes most of the 100 ms
- Filters what must not appear

## Answer
### Requirements
Ten suggestions for a beginning, quickly. It's fine if they are some hours old. Typing mistakes are left out for now.

### Estimates
- 5 billion × 6 / 100,000 = 300,000 per second
- 200 million × 100 bytes = 20 GB, which fits in the memory of one server
- 600,000 / 100,000 = 6 servers

So every server can have all the data. We need more of them only for speed and safety.

### API
`GET /suggestions?q=sys&lang=en` returns up to ten texts. The answer may be kept for an hour.

### Data
- In memory: from each beginning to ten IDs of searches, and from each ID to its text. A trie does the same with less memory, and keeps the ten best at each node.
- In a database: `searches(text, count, day)`

### Drawing
```mermaid
flowchart TD
  B[Browser] --> C[CDN]
  C --> S[Suggestions in memory]
  B -- search --> A[Search]
  A --> Q[[Log]]
  Q --> H[Count by hour]
  H --> D[(Counts)]
  D --> J[Build the table]
  F[Filter] --> J
  J --> O[(Files)]
  O -.-> S
```

### Deep dives
**Why not search each time?** For `s`, millions of searches would have to be compared. So we do the work before: for each beginning, the ten best are ready, and a request is a single lookup.

**Building.** Searches go into a log. A job counts them by hour, and multiplies older counts by a bit less each day, so that last year's news fades. Another job makes the table, leaves out what the filter knows and what fewer than some tens of people have searched for, which also keeps out names and numbers of private people. It writes a file. Each server loads the new file next to the old one, and then switches.

**News.** A small second table has only what suddenly grew in the last hour. The server mixes both.

**Fewer requests.** The browser waits for a break of 50 ms while typing. It remembers the answers of this page. The CDN keeps those for one or two letters, which are the same for everybody.

### Trade-offs
- **All data on each server** is simple, and one that fails doesn't matter. With many languages, each gets its own servers.
- **Personal suggestions** would be better, but can't be kept on a CDN. The browser can add the user's own last searches by itself.
- **Count only one search in ten.** The ten best stay the same, and the log is a tenth of the size. But rare searches become less exact.

=====
# Design a Search for Posts
hard | Search, Messaging
from: post-search

Design the search of a social network: find all posts with a word, sorted by time or by likes. You may not use a ready search engine.

- 10,000 posts are written per second, with 1 KB each.
- 100,000 likes and 10,000 searches come per second.
- A search takes less than 500 ms. A new post can be found within a minute.

## Estimates
How much storage do the posts of a year need, without copies? | 1e4 * 1e3 * 1e5 * 365 / 1e12 | TB
A post has 20 different words that count. How many entries does the index get per second? | 1e4 * 20 | per second
An entry has 20 bytes. How much does the index grow per day? | 2e5 * 20 * 1e5 / 1e9 | GB

## Checklist
- Explains an inverted index: from a word to the posts that have it
- Prepares words: small letters, endings, and words that are everywhere
- Says how the index is split, and compares splitting by word and by post
- Answers a search for two words
- Updates the index in the background from the changes of the database
- Has a way to sort by likes without changing the index with each like
- Keeps old and rare entries on cheaper storage
- Caches common searches

## Answer
### Requirements
Search by words, sort by time or likes, pages. A search may miss a post of the last seconds. Writing a post mustn't wait for the index.

### Estimates
- 10,000 × 1 KB × 100,000 × 365 ≈ 365 TB per year
- 10,000 × 20 = 200,000 entries per second
- × 20 bytes × 100,000 = 400 GB per day, about 146 TB per year

The index is nearly half as large as the posts. It can't all be in memory.

### API
- `GET /search?q=&sort=time&after=` returns posts and where to go on
- `POST /posts` and `PUT /posts/{id}/like` belong to other services

### Data
- `posts` and `likes` in their own databases
- The index: `word → [(postId, at, likes), ...]`, newest first. The likes are rounded, as explained below.

### Drawing
```mermaid
flowchart TD
  P[(Posts)] -. changes .-> Q[[Events]]
  L[(Likes)] -. changes .-> Q
  Q --> W[Index writers]
  W --> I[(Index of this week)]
  I -.-> O[(Older index)]
  A[App] --> S[Search]
  S --> C[(Cache)]
  S --> I
  S --> O
  S --> P
```

### Deep dives
**Writing.** A writer takes each new post from the events, cuts it into words, makes them small, cuts off endings and leaves out words such as "the". It collects entries in memory, writes them as sorted files, and joins small files to larger ones in the background. So the disk is only written in order.

**Splitting.** If we split by word, a search asks one server. But the server with a popular word gets all the load. If we split by post, each search asks all servers, and each has the same load. We split by time first, a part per week, and then by post. Most searches find enough in the newest week and never touch the others.

**Two words.** Each server has both lists, sorted by time. It goes through them side by side and keeps the posts that are in both.

**Likes.** 100,000 per second would rewrite the index all the time. So we update an entry only when its likes pass 1, 2, 4, 8 and so on, which is rarely more than 20 times. A search takes the best 500 by this number, asks for the exact likes, and sorts again.

### Trade-offs
- **All words or few?** Leaving out common words saves much, but then nobody finds "The Who".
- **Old weeks** go to slow, cheap storage. A search there may take a second, and the app says so.
- **The cache** keeps results for a minute. That's as old as the index may be anyway, and during big events most people search for the same.

=====
# Design a Web Crawler
medium | Messaging, Storage
from: web-crawler

Design a program that reads the whole web for a search engine: begin with some addresses, load each page, save its text, and follow its links.

- 10 billion pages have to be read within 30 days. A page has 100 KB.
- No site may be overloaded, and the rules in `robots.txt` count.
- It goes on where it was after servers fail.

## Estimates
How many pages have to be loaded per second? | 1e10 / 30 / 1e5 | per second
How much traffic is that, in gigabits per second? | 1e10 / 30 / 1e5 * 1e5 * 8 / 1e9 | Gbps
A page takes half a second, and one server loads 200 at the same time. How many servers are needed at least? | 1e10 / 30 / 1e5 / (200 / 0.5) | servers

## Checklist
- Keeps a list of addresses to load, which survives a failure
- Waits between two requests to the same site, over all servers
- Reads and respects robots.txt
- Doesn't load the same address twice, and brings addresses into one form
- Notices pages with the same content
- Protects itself from endless sites
- Separates loading from reading the text
- Tries again after errors, with longer and longer breaks, and gives up at some point
- Thinks about DNS, which is asked for every site

## Answer
### Requirements
Load, save the text, follow links. Being polite comes before being fast. A page that is missing or read twice is no problem.

### Estimates
- 10 billion / 30 days / 100,000 ≈ 3,300 pages per second
- × 100 KB × 8 ≈ 2.7 Gbps
- One server does 200 / 0.5 = 400 per second, so 9 servers, better 20

The storage is the larger problem: 1 PB for all pages, or a quarter of that if compressed.

### API
Nobody outside uses it. Inside, there is a list with `add(address, depth)` and `next()`, and the result is a file with text for each page.

### Data
- `addresses(hash, address, site, depth, status, loadedAt)`, split by site
- `sites(site, rules, pause, nextAt)`
- Pages and texts in an object store
- A Bloom filter of all known addresses. With 10 bits each, 10 billion need 12.5 GB.

### Drawing
```mermaid
flowchart TD
  S[First addresses] --> Q[[Lists by site]]
  Q --> L[Loaders]
  L --> N[(DNS and rules)]
  L --> W[Web]
  L --> O[(Pages)]
  L --> P[[To read]]
  P --> R[Readers]
  R --> T[(Texts)]
  R --> F[New addresses only]
  F --> Q
```

### Deep dives
**Polite.** Each site has its own list, and belongs to one loader at a time. After each page, we note when the site may be asked again: after the pause in its rules, or a second. Loaders take the site whose time came first. So no lock over all servers is needed, and 3,300 pages per second come from thousands of sites at once.

**Nothing twice.** We bring an address into one form: small letters in the name, no part after `#`, no session IDs. Then the Bloom filter says whether it's new. Sometimes it's wrong and we miss a page, which is fine. After loading, a hash of the text shows whether we have the same page under another address.

**Endless sites.** A calendar has a next month forever. We stop after 20 links from the start, and after a number of pages for each site.

**Failures.** An address leaves its list only when its page is saved. If a loader dies, another gets it again. After errors we wait one minute, then two, then four, and give up after five tries.

### Trade-offs
- **Loading and reading apart** costs a second queue, but readers can be changed and run again without loading the web once more.
- **In which order?** Just one after the other would give us all pages of a few large sites first. Pages with many links to them should come earlier.
- **Pages that need JavaScript** take a real browser, which is about 50 times as slow. We do it only for sites that are empty without it.
