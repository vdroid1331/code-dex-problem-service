# Design a Ride Sharing App
hard | Real Time, Databases
from: uber, numbers:ride-hailing-location-updates

Design an app such as Uber. Riders ask for a car and see the price first. Drivers nearby get the request, and accept it or not.

- At the peak, 5 million drivers are online, and each sends its place every 5 seconds.
- People request 20 million rides a day.
- Within a minute, a rider has a driver or hears that there is none.
- A ride never gets two drivers, and a driver never two rides.

Ratings and rides that are booked in advance aren't needed.

## Estimates
How many places arrive per second at the peak? | 5e6 / 5 | per second
You keep only the last place of each driver, with 100 bytes. How much memory is that? | 5e6 * 100 / 1e6 | MB
How many rides are requested per second on average? | 2e7 / 1e5 | per second

## Checklist
- Notices that places are the largest load, and keeps them out of the main database
- Finds drivers nearby with geohashes, cells or a similar index
- Explains how a driver never gets two requests at once
- Says what happens if a driver doesn't answer
- Survives a server that fails in the middle of the search for a driver
- Splits the system by region
- Describes the states of a ride
- Shows the rider where the car is

## Answer
### Requirements
Price, request, offer, accept, follow the ride. Finding a driver has to be exact: one ride, one driver. Places may be a few seconds old or get lost.

### Estimates
- 5 million / 5 = 1 million places per second
- 5 million × 100 bytes = 500 MB
- 20 million / 100,000 = 200 rides per second

So places are 5,000 times as many as rides, but fit in the memory of one server. They need speed and no durability, and rides the opposite.

### API
- `POST /rides/estimate` with `{ from, to }` returns an ID, a price and a time
- `POST /rides/{id}/request`
- `POST /rides/{id}/answer` with `{ accept }`, from the driver
- `place { lat, lng }` from the driver, over an open connection

### Data
- `rides(id, riderId, driverId, from, to, price, status)` in SQL. The status goes from `estimated` to `searching`, `accepted`, `driving` and `done`, or to `cancelled`.
- In Redis, for each region: the place of each driver in an index for places, and `offer:{driverId}`, which ends after 10 seconds

### Drawing
```mermaid
flowchart TD
  D[Driver] --> L[Places]
  L --> X[(Places in memory)]
  R[Rider] --> S[Rides]
  S --> B[(Rides)]
  S --> Q[[Queue per region]]
  Q --> M[Matching]
  M --> X
  M --> K[(Offers)]
  M -- offer --> D
  S --> V[Map service]
```

### Deep dives
**Who is nearby?** The world is divided into cells, and each driver is in the list of one cell. We look in the cell of the rider and those around it, and sort by driving time, not by distance, since a river may be in between.

**One offer at a time.** Before a driver gets a request, we set `offer:{driverId}` only if it isn't there, in one step, and it ends after 10 seconds. If that fails, somebody else has asked this driver, and we take the next. When the driver accepts, the database changes the ride only if it is still `searching`. So even if the lock ended too early, the ride gets one driver.

**A server fails.** The request stays in the queue until a driver has accepted or a minute is over. If the matching server dies, another one gets it again and goes on.

### Trade-offs
- **One offer after the other** is fair and quiet, but slow. With ten offers at once it's faster, and nine drivers are disappointed.
- **Fewer places.** A driver who waits at a stand can send less often. The app decides by speed, which saves much of the load.
- **Ten times as big?** A ride begins and ends in about the same region, so each region has its own matching and memory. A concert is harder: we raise the price there and queue the requests.

=====
# Design an App to Find Restaurants
medium | Search, Databases
from: yelp

Design an app such as Yelp. People search for places nearby by name or kind, read about them, and rate them with 1 to 5 stars and a text.

- There are 10 million places. 10 million people use it each day, and each searches 5 times.
- A search takes less than 500 ms.
- Each person can rate a place once, and the average is always shown.

## Estimates
How many searches are there per second on average? | 1e7 * 5 / 1e5 | per second
There are 100 million ratings with 500 bytes each. How much storage is that? | 1e8 * 500 / 1e9 | GB
In the search index, a place has 1 KB. How much is it for all? | 1e7 * 1e3 / 1e9 | GB

## Checklist
- Notices that the numbers are small, and keeps the design simple
- Explains why an index on latitude and another on longitude aren't enough
- Combines place, text and kind in one search
- Keeps the search index up to date with the database
- Lets the database make sure that there is one rating per person
- Stores the number of ratings and their sum, and changes them safely
- Uses copies of the database for reading
- Sorts by more than the average, such as one rating with 5 stars

## Answer
### Requirements
Search, look, rate. People read a thousand times as often as they write. A new rating may appear in the search after some seconds.

### Estimates
- 10 million × 5 / 100,000 = 500 searches per second
- 100 million × 500 bytes = 50 GB
- 10 million × 1 KB = 10 GB

Everything fits on one server. We need more only so that one can fail. Saying this is part of a good answer.

### API
- `GET /places?q=&kind=&lat=&lng=&radius=&after=`
- `GET /places/{id}` and `GET /places/{id}/ratings?after=`
- `PUT /places/{id}/my-rating` with `{ stars, text? }`

### Data
- `places(id, name, kind, lat, lng, ratingCount, ratingSum)`
- `ratings(placeId, userId, stars, text)`, unique for both IDs together

Both are in PostgreSQL. A search index has the places as well.

### Drawing
```mermaid
flowchart TD
  A[App] --> G[Gateway]
  G --> S[Search]
  G --> P[Places]
  G --> R[Ratings]
  S --> E[(Search index)]
  P --> C[(Copies)]
  R --> D[(Main database)]
  D -.-> C
  D -. changes .-> E
```

### Deep dives
**Nearby.** With an index on latitude, the database finds everything in a strip around the whole world. We need an index that knows two directions at once: cells such as geohashes, or an R-tree such as in PostGIS. A search engine has that, and also finds words with typing mistakes and filters by kind, all in one request.

**One rating per person.** If the service looks first and then writes, two quick clicks can both find nothing. The unique index in the database can't be tricked. A second rating replaces the first.

**The average.** Calculating it from all ratings each time is slow for popular places. So in the same transaction as the rating, we add to `ratingCount` and `ratingSum`. The database does this with `SET ratingSum = ratingSum + 5`, so two at once don't overwrite each other.

**Up to date.** The search index follows the log of changes of the database. If it's lost, we build it again from the database.

### Trade-offs
- **A search engine or only PostgreSQL?** With PostGIS and its text search, one database would do for the beginning. A second system has to be run and kept in step.
- **Fair order.** One rating with 5 stars shouldn't beat 500 with 4.8. We calculate as if each place had ten more average ratings.
- **Ten times as big?** Still small. Copies for reading and a cache for popular cities are enough.

=====
# Design a Grocery Delivery Service
medium | Databases, Caching
from: local-delivery-service

Design an app that brings groceries within an hour. Each warehouse has its own stock. People see only what can reach them in time, and order several things at once.

- There are 5,000 warehouses, each with up to 20,000 different things.
- 10 million people look for something each day, about 20 times each. They place 1 million orders a day.
- The last bottle of milk may be sold only once. An order is complete or doesn't happen.

## Estimates
How often is the stock looked at per second on average? | 1e7 * 20 / 1e5 | per second
How many orders are placed per second on average? | 1e6 / 1e5 | per second
How many rows does the table of the stock have at most? | 5000 * 20000 / 1e6 | million rows

## Checklist
- Separates looking, which may be a bit old, from ordering, which must be exact
- Finds the warehouses by driving time, and remembers the result
- Takes all things of an order from the stock in one transaction
- Never lets the stock go below zero
- Avoids two orders that wait for each other
- Reserves things while somebody pays, and gives them back
- Splits the data by region
- Makes sure that a repeated order isn't delivered twice

## Answer
### Requirements
See what's there, order it. Looking has to be fast. Ordering has to be right, even if it takes a second.

### Estimates
- 10 million × 20 / 100,000 = 2,000 per second
- 1 million / 100,000 = 10 orders per second, perhaps 100 in the evening
- 5,000 × 20,000 = 100 million rows, which one database can hold

With so few orders, normal transactions are good enough. There is no need for anything clever.

### API
- `GET /items?lat=&lng=&q=&after=` returns what can be there within an hour
- `POST /orders` with `{ id, address, items: [{ itemId, count }] }` returns the order, or what is missing

### Data
- `warehouses(id, lat, lng, region)`
- `stock(warehouseId, itemId, count)`
- `orders(id, userId, warehouseId, status)` and `order_items(orderId, itemId, count, price)`

Stock and orders are in the same SQL database, so that one transaction can change both.

### Drawing
```mermaid
flowchart TD
  A[App] --> G[Gateway]
  G --> L[Look]
  G --> O[Order]
  L --> N[Nearby]
  N --> T[Travel times]
  L --> C[(Cache)]
  L --> R[(Copies)]
  O --> D[(Main database)]
  O --> P[Payment]
  D -.-> R
```

### Deep dives
**What can reach me?** We take the warehouses within 50 km, which are few, and ask a map service for the driving time. The result is the same for everybody in the same block, so it stays in the cache for some minutes.

**The last bottle.** In one transaction, for each thing: `UPDATE stock SET count = count - 2 WHERE ... AND count >= 2`. If one of them changes no row, something is missing, and the whole order is undone. The database locks each row for a moment, so a second order has to wait and then sees the new count.

**Waiting for each other.** One order takes milk and then bread, and another one bread and then milk. Both may wait forever. So every order takes its things sorted by ID.

**Paying.** The order takes the stock and gets the status `reserved`. If the payment isn't there after 10 minutes, a job gives everything back. The app chose the ID of the order, so sending it again finds the first one.

### Trade-offs
- **Old stock.** The list may show milk that has just been sold. That's better than making each look slow. The order tells the truth.
- **One warehouse for each order** is simple. Two warehouses would mean two drivers, and one transaction over two regions.
- **Ten times as big?** Regions never share an order, so each can have its own database.

=====
# Design a Ticket Shop
hard | Databases, Caching
from: ticketmaster

Design a shop such as Ticketmaster: look for concerts, choose seats on a map, and pay within 10 minutes.

- 10 million people look around each day, and each opens 10 pages.
- When a famous band sells 50,000 tickets, 2 million people come in the same minute.
- No seat is ever sold twice.
- Looking around has to work even while such a sale is going on.

## Estimates
How many pages are opened per second on an average day? | 1e7 * 10 / 1e5 | per second
2 million people each send 6 requests in the first minute. How many requests are that per second? | 2e6 * 6 / 60 / 1e3 | thousand per second
500 people are let in per minute, and each buys 2 tickets. After how many minutes are 50,000 tickets gone? | 5e4 / 2 / 500 | minutes

## Checklist
- Separates looking around from buying
- Reserves a seat for some minutes, and frees it if nobody pays
- Shows why no seat can be sold twice, even if a lock ends too early
- Lets people wait in a queue before a big sale, and treats them fairly
- Handles a payment that arrives after the 10 minutes
- Shows others that a seat is taken
- Searches with a search index, and caches pages that hardly change
- Does something against bots

## Answer
### Requirements
Search, look, reserve, pay. Selling has to be exact, so we rather refuse than sell twice. Looking has to be fast and always there.

### Estimates
- 10 million × 10 / 100,000 = 1,000 pages per second
- 2 million × 6 / 60 = 200,000 per second, which is 200 times as much
- 50,000 / (500 × 2) = 50 minutes

We can't be ready for that minute all year. So people have to wait outside.

### API
- `GET /events?q=&city=&from=&after=` and `GET /events/{id}`
- `POST /events/{id}/reservations` with `{ seatIds }` returns a reservation and when it ends
- `POST /reservations/{id}/pay`

### Data
- `events(id, name, placeId, at)`
- `seats(eventId, seatId, price, status, reservationId, reservedUntil)`, with a status of `free`, `reserved` or `sold`
- `reservations(id, userId, status, paymentId)`

All are in SQL, split by event. A search index has the events.

### Drawing
```mermaid
flowchart TD
  U[Browser] --> C[CDN]
  U --> W[Waiting room]
  W --> B[Booking]
  U --> E[Events]
  E --> S[(Search index)]
  E --> R[(Cache)]
  B --> D[(Seats)]
  B --> P[Payment provider]
  P -. result .-> B
  D -.-> S
```

### Deep dives
**Reserving.** One statement takes the seat: set it to `reserved` until in 10 minutes, where it is `free` or its time is over. If it changed no row, somebody was faster. No job has to free seats, since an old reservation simply no longer counts. Redis could hold these locks as well, and would take load from the database. But then there are two truths, so the last check stays in the database.

**Paying.** The provider tells us the result with a call, perhaps twice. We mark the seats as `sold` only if they still belong to this reservation. If the time was over and the seat is gone, we pay the money back at once.

**The waiting room.** Before a big sale, people get a number, in a random order for all who were there at the beginning. Every few seconds we let some in, as many as the booking can take. They get a signed pass, without which booking refuses them. The page of the waiting room comes from the CDN and hardly touches our servers.

### Trade-offs
- **10 minutes** are comfortable, but block seats that nobody buys. With 3 minutes, more people get a chance.
- **The map of the seats** may be a few seconds old. A click on a taken seat gets a friendly answer. Sending each change to everybody would cost more than it helps.
- **Very popular events** all hit one part of the database. The waiting room limits that, and a big event can get a part of its own.

=====
# Design an Online Auction
hard | Real Time, Databases
from: online-auction

Design an auction house such as eBay. People offer something until a certain time, others bid, and the highest bid wins.

- 10 million auctions run at once, and 100 million people use it each day.
- Each bids once a day on average, and looks at 20 auctions.
- No bid may be lost, and it must be clear who was first.
- Everybody who looks at an auction sees the highest bid at once.

## Estimates
How many bids arrive per second on average? | 1e8 / 1e5 | per second
A bid has 500 bytes. How much storage do the bids of a year need? | 1e8 * 500 * 365 / 1e12 | TB
An auction has 1 KB. How much do the 10 million that are running need? | 1e7 * 1e3 / 1e9 | GB

## Checklist
- Makes sure that two bids at the same moment can't both win
- Keeps a transaction short, and locks only one auction
- Saves each bid before it is checked, and also those that were too low
- Keeps the bids of one auction in order
- Sends the new highest bid to all who are looking, also from other servers
- Ends auctions in time, and says which clock counts
- Handles many bids in the last seconds
- Makes sure that a repeated bid counts once

## Answer
### Requirements
Offer, bid, look, win. Bids have to be exact and may never disappear. The price on the page may be a second old.

### Estimates
- 100 million / 100,000 = 1,000 bids per second, perhaps 10,000 in the evening
- 100 million × 500 bytes × 365 ≈ 18 TB per year
- 10 million × 1 KB = 10 GB

### API
- `POST /auctions` with `{ item, startPrice, endsAt }`
- `POST /auctions/{id}/bids` with `{ id, amount }`
- `GET /auctions/{id}` and `GET /auctions/{id}/bids?before=`
- `GET /auctions/{id}/live` stays open and sends the highest bid

### Data
- `auctions(id, sellerId, item, endsAt, highestBid, highestBidder, status)`
- `bids(auctionId, id, userId, amount, at, status)`, with a status of `accepted` or `too low`

Both are in SQL and split by `auctionId`, so everything about one auction is on one server.

### Drawing
```mermaid
flowchart TD
  U[Browser] --> A[Auctions]
  U --> B[Take bids]
  B --> Q[[Queue by auction]]
  Q --> W[Check bids]
  W --> D[(Auctions and bids)]
  W --> P[[Channels]]
  P --> L[Live servers]
  L --> U
  J[Ending] --> D
  A --> D
```

### Deep dives
**Who is the highest?** If we looked up the highest bid and then wrote a new one, two bids of 100 could both win. So the highest bid is a field of the auction, and one transaction changes it: `UPDATE auctions SET highestBid = 100 WHERE id = ... AND highestBid < 100 AND endsAt > ...`. It locks one row for a moment. If no row changed, the bid was too low, and we save it as such.

**No bid is lost.** We confirm a bid once it is in the queue, which keeps several copies. The queue is split by auction. So bids of one auction are checked in the order in which they arrived, and a rush on one doesn't stop the others. The browser sees "received" first, and "highest" or "too low" a moment later.

**Everybody sees it.** Looking needs only one direction, so server-sent events are enough. Each live server subscribes to the channels of the auctions that its viewers look at.

**The end.** The time at which the bid reached our queue counts, not the one in the browser. A job ends an auction only after all bids until then are checked.

### Trade-offs
- **A queue or directly into the database?** Directly is simpler, and the answer is final at once. The queue protects from a rush and from a database that is away. With 1,000 bids per second, both are right.
- **The last second.** People wait until the end. If each late bid adds two minutes, the price is fairer, and the rush smaller.
- **Ten times as big?** Auctions have nothing to do with each other, so more parts are enough. One famous auction can't be split, but one row still takes hundreds of bids per second.

=====
# Design a Payment System
hard | Payments, Databases
from: payment-system

Design a service such as Stripe. Shops ask for a payment, customers enter their card, and the shop hears whether it worked. The banks and card networks are outside.

- It handles up to 10,000 payments per second.
- Nobody pays twice, and no payment disappears, whatever fails.
- Each change can be proved years later.
- Card numbers never reach the shops.

## Estimates
Each payment needs 500 bytes. How much storage is that per day if the peak lasts all day? | 1e4 * 500 * 1e5 / 1e9 | GB
A card network answers after 2 seconds on average. How many payments are waiting at once at the peak? | 1e4 * 2 | payments
Each payment makes 4 entries in the ledger. How many writes per second is that at the peak? | 1e4 * 4 | per second

## Checklist
- Handles a repeated request with a key, so that nobody pays twice
- Says what happens if the card network doesn't answer
- Describes the states of a payment
- Never changes entries in the ledger, and adds new ones instead
- Compares its own books with those of the bank each day
- Keeps card numbers in a small, separate part
- Tells the shop with a signed call, and repeats it
- Stores money as whole cents, with the currency
- Chooses being exact over always being there, and says why

## Answer
### Requirements
Create a payment, pay, hear the result, pay back. If in doubt, we refuse or wait. A wrong booking is worse than a late one.

### Estimates
- 10,000 × 500 bytes × 100,000 = 500 GB per day
- 10,000 × 2 seconds = 20,000 payments that wait for an answer
- 10,000 × 4 = 40,000 entries per second

So the database has to be split, and no payment may hold a thread or a transaction while it waits.

### API
- `POST /payments` with `{ amount, currency, orderId }` and a header `Idempotency-Key`
- `POST /payments/{id}/confirm` with a token of the card, not its number
- `GET /payments/{id}`
- A call to the shop: `{ paymentId, status }`, with a signature

### Data
- `payments(id, shopId, amount, currency, status)`, with a status of `created`, `processing`, `succeeded` or `failed`
- `ledger(id, paymentId, account, amount, at)`. The entries of a payment add up to zero.
- `keys(shopId, key, answer)`, unique

All are in SQL, split by shop.

### Drawing
```mermaid
flowchart TD
  S[Shop] --> P[Payments]
  B[Customer] --> V[Card vault]
  P --> D[(Payments and ledger)]
  P --> V
  V --> N[Card network]
  D -. changes .-> Q[[Events]]
  Q --> H[Calls to shops]
  Q --> A[(Archive)]
  R[Comparison] --> D
  R --> N
```

### Deep dives
**Nobody pays twice.** The shop sends a key with each payment. We save it in the same transaction as the payment. If the same key comes again, we return the first answer. We also give the card network an ID of our own, so that our repeats are recognised there.

**No answer.** After a timeout, we don't know whether the money moved. So we neither say "failed" nor try again blindly. The payment stays in `processing`, and a job asks the network for the state of our ID until it is clear.

**The ledger.** Each payment takes from one account and gives to others, in one transaction. Entries never change. Paying back is a new entry in the other direction. So we can calculate every balance again at any time. Each night, we compare with the list of the bank and report each difference.

**Cards.** The field for the number is in a frame of ours, so the shop never sees it. The vault is a small service with its own network and keys, and gives the others only a token.

### Trade-offs
- **Exact or always there?** If the main database of a shop is away, we refuse payments for some seconds until its copy takes over. A copy that lags behind must not.
- **Calls to shops** can arrive twice or in the wrong order. The shop should look at the ID, or ask us for the state.
- **Ten times as big?** More parts by shop. One very large shop may need several accounts, which are added up later.
