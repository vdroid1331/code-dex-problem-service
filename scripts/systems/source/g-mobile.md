# Design a Library That Loads Images
medium | Mobile Development, Caching
read: [How Coil builds its image pipeline](https://coil-kt.github.io/coil/image_pipeline/), [Caching in Glide](https://bumptech.github.io/glide/doc/caching.html)

Design the part of an app that gets an image from an address onto the screen. Other developers write a single line for it, such as `load(url, into: view)`, and never think about it again.

- The app has lists with photos in which people scroll fast, and about 20 images are visible at once.
- The photos have 4,000 × 3,000 pixels and about 2 MB, and are shown with 400 × 300 pixels.
- It has to run on phones with 2 GB of memory.
- Images that were seen yesterday appear without a connection.
- A row never shows the picture of another one.

## Estimates
How much memory does one photo need in full size, with 4 bytes per pixel? | 4000 * 3000 * 4 / 1e6 | MB
How much memory do all 20 visible images need in the size in which they are shown? | 400 * 300 * 4 * 20 / 1e6 | MB
Somebody looks at 200 new photos a day. How much data is that if each has 2 MB? | 200 * 2 | MB

## Checklist
- Asks for the sizes, the devices and how important offline is
- Calculates memory from pixels, and not from the size of the file
- Loads each image only in the size in which it is shown
- Has one cache in memory and one on the disk, and says what is in each
- Gives both caches a limit, and says what is removed first
- Starts only one download if several views want the same image
- Stops or ignores a download when the row is used for something else
- Keeps reading and decoding away from the main thread
- Says what is shown while loading and after an error
- Reacts when the system needs memory

## Answer
### Requirements
One line for the caller, and sensible defaults: a placeholder, an image that fades in, and a symbol after an error. The library decides about threads, sizes and caches. We leave out videos and editing.

What counts is a smooth list. An image that appears 100 ms later is fine, and a picture in the wrong row isn't.

### Estimates
- 4,000 × 3,000 × 4 bytes = 48 MB for one photo. Ten of them end the app on a weak phone.
- 20 × 400 × 300 × 4 bytes = 9.6 MB for everything that is visible. So the size decides, and not the cache.
- 200 × 2 MB = 400 MB a day. If the server can send small versions of 40 KB, it's 8 MB.

### API
- `load(url, into: view, placeholder, size = size of the view)`
- `load(url) → task`, which can be canceled, for everything that isn't a view
- `prefetch(urls)` for the rows that come next
- `clear(memory | disk)`

Everything else can be replaced from outside: how to download, how to decode, and how large the caches are. This is also how tests work without a network.

### Data
- **In memory:** finished images, with the key `url + size`. The limit is a part of the app's memory, such as 20%. What wasn't used for longest goes first.
- **On the disk:** the files as they came, with the key `url`. The limit is 250 MB, and the headers of the server say how long they are valid.
- **On their way:** a table from key to the running download and all who wait for it
- **For each view:** the key that it wants now

### Drawing
```mermaid
flowchart TD
  V[View] --> L[Load url and size]
  L --> M[(Memory)]
  M -- missing --> W{On its way?}
  W -- yes --> J[Wait for it, too]
  W -- no --> D[(Disk)]
  D -- missing --> N[Download]
  N --> D
  D --> E[Decode in the right size]
  E --> M
  E --> C{Does the view still want it?}
  J --> C
  C -- yes --> S[Show]
  C -- no --> X[Forget]
```

### Deep dives
**The right size.** First read only the head of the file, which has the width and height. Then decode with a factor: a tenth in both directions is a hundredth of the memory. If the view has no size yet, wait until it was measured. If our server can make small versions, ask for these, and save most of the data as well.

**The wrong picture.** Each view remembers the key that it wants. `load` sets it, and the old task is canceled. When an image arrives, we compare the key once more on the main thread, because a cancellation can come too late.

**One download for ten rows.** The table of what is on its way is changed on one thread only, so it needs no lock. Canceling only removes one who waits. The download stops when nobody is left.

**Threads.** Few for downloads, such as four per server. Decoding needs the processor, so at most as many as there are cores. The last one that was asked for goes first, as it's what the user sees now.

**Little memory.** If the system warns, we halve the cache, and empty it in the background. Everything is still on the disk, and there again after some milliseconds.

**Errors.** Without a connection, show the symbol, and try again when it is back. A 404 isn't tried again, or each scroll would ask the server anew.

### Trade-offs
- **Keep finished images on the disk as well?** This saves decoding, but needs more space, and one file for each size. We only do it for images that are changed in a complicated way.
- **Smaller colors** with 2 bytes per pixel halve the memory, and show stripes in the sky. We use them on weak phones, for previews only.
- **Write it, or take one?** In a real app, take Coil, Glide, Kingfisher or SDWebImage. The design explains what their settings do.

=====
# Design a Feed That Works Offline
medium | Mobile Development, Caching, Databases
read: [Offline-first apps, in the guide for Android](https://developer.android.com/topic/architecture/data-layer/offline-first)

Design the app for a social network, from the phone's point of view: a list of posts with pictures, likes, and posts of one's own. The server is there already, and you may say what its API should look like.

- The app shows something useful within a second after the tap on its icon.
- Without a connection, the last posts can be read, and likes and new posts are sent later.
- People look at about 100 posts a day, and open the app 10 times.
- New posts at the top don't push away what somebody is reading.

## Estimates
Each post has 2 KB of text and data. How much is that for the 100 posts of a day? | 100 * 2 | KB
Each of these posts has one picture of 150 KB. How much is that a day? | 100 * 150 / 1000 | MB
We keep the last 500 posts with their pictures on the phone. How much space is that? | 500 * (150 + 2) / 1000 | MB

## Checklist
- Asks what has to work offline, and what doesn't
- Lets the screen read only from the local database
- Shows what is saved first, and loads new posts behind it
- Uses a cursor for pages, and can say why page numbers fail here
- Has a queue for likes and posts that survives a restart
- Gives each post that is made on the phone an id, so sending twice does no harm
- Shows a like at once, and takes it back if the server refuses
- Limits how much is kept on the phone, and says what is removed
- Keeps the place in the list when new posts arrive
- Says how the app learns about new posts

## Answer
### Requirements
Reading works offline for the last posts. Liking and writing do, too, but others see it later. Searching, and the profiles of strangers, need a connection, and the app says so.

We show the time of the last update, so nobody takes yesterday's posts for new ones.

### Estimates
- 100 × 2 KB = 200 KB of text a day. That is nothing.
- 100 × 150 KB = 15 MB of pictures. These decide about data and battery.
- 500 × 152 KB = 76 MB on the phone. That is fine, and it's our limit.

### API
- `GET /feed?before=cursor&limit=20` for older posts
- `GET /feed?after=cursor` for everything that is new, and posts that were changed or removed
- `POST /posts` with an id from the phone
- `PUT /posts/:id/like` and `DELETE /posts/:id/like`: whoever sends it twice changes nothing
- Each post has the addresses of its picture in several sizes, and its width and height

### Data
Tables in the local database:
- **posts:** id, author, text, picture, likes, liked by me, state (`sent`, `waiting`, `failed`)
- **feed:** the order of the posts, with the cursor before and after each piece
- **outbox:** id, kind, post, number of tries, next try

Pictures are files in the cache for images, and not in the database.

### Drawing
```mermaid
flowchart LR
  S[Screen] -- watches --> DB[(Local database)]
  S -- like, post --> R[Repository]
  R --> DB
  R --> O[(Outbox)]
  O --> W[Work in the background]
  W <--> A[API]
  A --> R
  P[Push message] --> R
```

### Deep dives
**The start.** The screen shows the posts from the database after some hundred milliseconds. At the same time, `after=cursor` asks for new ones. Nobody sees an empty page with a wheel, except at the very first start.

**New posts on top.** They go into the database, but the list stays where it is, and a button says "5 new posts". The list finds its place by the id of the first visible post, and not by its number.

**Pages.** With `page=2`, each new post shifts all others, so some appear twice. A cursor means "older than this post", and stays right. If we were away for a week, there is a gap between new and old posts. The table `feed` remembers it, and loads it when somebody scrolls there.

**Likes.** The heart is red at once, and the change is in the outbox, in one transaction. Like and unlike of the same post cancel each other out while they wait. If the server says that the post is gone, we take the like back and remove the post.

**A post of one's own.** It appears on top at once, with a small clock. First the picture is uploaded, then the post, with the same id in each try. After a refusal, it stays there with "Not sent, try again". We never throw away what somebody has written.

**Clean up.** Once a day, everything beyond the last 500 posts is removed, except for one's own that are still waiting.

### Trade-offs
- **Push messages or asking?** A push for each post would empty the battery. We ask when the app is opened, and only get a push for messages to the user.
- **Load pictures ahead?** On Wi-Fi, those of the next ten posts. With mobile data, only two.
- **Likes of others** are always a bit old. An exact number isn't worth a connection that stays open.

=====
# Design an App That Tracks a Run
hard | Mobile Development, Streaming
read: [Foreground services on Android](https://developer.android.com/develop/background-work/services/fgs)

Design an app for runners: it records the way, shows speed and distance while running, and saves the run. It also goes on when the screen is off, and when the app that plays music needs the memory.

- A run takes an hour on average, and a marathon up to five.
- Distance and speed are on the screen, at most two seconds old.
- There may be no connection for the whole run.
- Nothing is lost, also if the battery is empty after 30 kilometers.
- An hour of running takes at most 10% of the battery.

## Estimates
One position per second: how many are there in a marathon of 5 hours? | 5 * 3600 | positions
Each position has 40 bytes. How much is that for the 5 hours? | 5 * 3600 * 40 / 1000 | KB
A million people run an hour a day, with one position per second. How many positions per second does the server get on average? | 1e6 * 3600 / 1e5 | per second

## Checklist
- Asks how precise it has to be, and what must be seen live
- Records on the phone, and needs no connection for it
- Uses what the system provides for work that goes on with the screen off
- Saves positions every few seconds, and not only at the end
- Filters positions that can't be true
- Says how distance and speed are calculated, and why not from two neighboring points alone
- Goes on after the app was ended, without a gap nobody notices
- Uploads the run afterwards in one piece, and can repeat it without harm
- Says what costs battery, and how it's saved
- Protects where somebody lives

## Answer
### Requirements
Record, show, save. While running, everything happens on the phone. After the run, it goes to the server, for other devices and for friends. Live maps for friends would be a second step.

The most important rule: a run that somebody has run must never be lost.

### Estimates
- 5 × 3,600 = 18,000 positions for a marathon
- × 40 bytes = 720 KB. This fits into a database without any trouble, and compressed it's far less.
- 1 million × 3,600 / 100,000 = 36,000 positions per second on average. As one file per run, it's only about 10 uploads per second. So we send the whole run afterwards.

### API
- `PUT /runs/:id` with the beginning, the end and the compressed positions. The id comes from the phone.
- `GET /runs?before=cursor` for the history, without positions
- `GET /runs/:id/track` for the map

### Data
On the phone:
- **runs:** id, state (`running`, `paused`, `done`, `sent`), beginning, distance, time
- **points:** run, time, latitude, longitude, height, accuracy. They are only ever added.
- The distance so far is saved together with the last point in one transaction, so both always fit together.

On the server: the summary in a database, and the positions as a file.

### Drawing
```mermaid
flowchart TD
  G[GPS and step sensor] --> T[Recorder, goes on with the screen off]
  T --> F[Filter]
  F --> C[Distance and speed]
  F --> DB[(Database on the phone)]
  C --> DB
  DB -- watches --> S[Screen and lock screen]
  DB --> U[Upload after the run]
  U --> A[API]
  A --> R[(Runs)]
  A --> O[(Files with tracks)]
```

### Deep dives
**Go on with the screen off.** On Android, a foreground service with the type "location" and a visible notification. On iOS, location updates in the background. The user starts it themselves, so both allow it. The recorder doesn't know the screen, which may come and go.

**If the app is ended anyway.** At the start, it looks for a run with the state `running`. If the last point is a minute old, it goes on by itself. If it's hours old, it asks: "Finish your run of 30.2 km?" Since points are saved every five seconds, at most these are missing.

**Filter.** GPS jumps, above all between tall buildings. We throw away points with an accuracy worse than 30 meters, and those that would need more than 12 meters per second. Somebody who stands at a red light still gets new positions, a few meters apart. So below a minimum distance, nothing is added.

**Speed.** From two neighboring seconds, an error of 3 meters is the whole speed. We take the distance of the last 15 seconds. In a tunnel, the step sensor goes on, with the length of a step that we have measured before.

**Battery.** The GPS needs the most, then the screen. We collect positions in the sensor and take them every five seconds while the screen is off. Nothing is sent during the run.

**Where somebody lives.** Most runs begin at home. For others, we cut off the first and the last 200 meters, on the server, and before anybody sees it. By default, runs are private.

### Trade-offs
- **One position per second or every five?** Fewer save battery, and cut corners. We take one per second while running, and fewer when walking.
- **Trust the phone's distance?** The server calculates it again from the same points with the same rules. If they differ, a newer version of the app was better, and we say so.
- **Live for friends** would need a connection and battery. If it comes, then one position every 30 seconds, separate from the recording, so that it can fail without harm.
