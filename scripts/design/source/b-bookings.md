# Seats of a Cinema
medium | State, Object-Oriented Programming
class CinemaSeats(int rows, int seats, int minutes)
hold(string user, string[] places, int time) string
pay(string id, int time) bool
cancel(string id, int time) bool
vacant(int time) int
look(string place, int time) string

Write the booking of seats for one show. The rows have the letters `A`, `B`, `C` and so on, and the seats of each row the numbers 1 to `seats`, so a place is called `B7`.

- `hold(user, places, time)`: reserves places for somebody who is about to pay. Return `wrong` if one of them doesn't exist or is there twice, and `taken` if one of them isn't free. In both cases nothing is reserved. Otherwise return the id of the booking: `H1` for the first one that worked, then `H2`, and so on.
- `pay(id, time)`: the places are sold. Return whether that worked. It doesn't if there is no such booking, or if it was paid, cancelled, or is over.
- `cancel(id, time)`: gives the places of a booking back that is still waiting for its payment. Return whether there was one. What is paid can't be cancelled.
- `vacant(time)`: how many places are free.
- `look(place, time)`: `free`, `sold`, or the user who holds it. The place always exists.

A booking without a payment is over after `minutes` minutes: if it was made at 10 and `minutes` is 5, it can be paid at 14, and at 15 its places are free. Times never go back.

## Sample
[2, 3, 5]
hold ann [A1,A2] 0
hold bob [A2,A3] 1
hold bob [C1] 1
look A2 2
vacant 2
pay H1 5
hold bob [A2,A3] 5
pay H2 9
cancel H2 9
look A3 20
vacant 20

## Checklist
- A booking is a class with its state, and knows itself whether it is over
- It is checked for all places first, and only then are they taken
- That a booking is over needs no clock in the background: it is found out when somebody asks
- The states are free, held and sold, and it is clear which change is allowed
- The time comes from outside, which makes the code easy to test
- It is easy to say where a lock is needed if two people book at the same time

## Design
```mermaid
classDiagram
    class CinemaSeats {
        -Map~String, Booking~ places
        -Map~String, Booking~ bookings
        +hold(user, places, time) String
        +pay(id, time) bool
    }
    class Booking {
        +user
        +places
        +until
        -state
        +isWaiting(time) bool
        +blocks(time) bool
        +pay()
        +cancel()
    }
    CinemaSeats "1" *-- "*" Booking
```

```mermaid
stateDiagram-v2
    [*] --> Held: hold
    Held --> Sold: pay
    Held --> Free: cancel
    Held --> Free: time is over
```

- **Each place points to its last booking**, and only that booking says whether the place is taken. So nothing has to be cleaned up when the time is over.
- **Two people at once** are the heart of this question. In one program, a lock around `hold` is enough. With a database, it is one update with a condition, or a unique index on show and place, and whoever comes second gets an error.
- **Questions that often follow:** several shows and halls, other prices for some rows, and suggesting places next to each other.

## Python
```python
class Booking:
    def __init__(self, user, places, until):
        self.user, self.places, self.until, self.state = user, places, until, "held"

    def is_waiting(self, time):
        return self.state == "held" and time < self.until

    def blocks(self, time):
        return self.state == "sold" or self.is_waiting(time)


class CinemaSeats:
    def __init__(self, rows, seats, minutes):
        self.minutes = minutes
        self.places = {f"{chr(65 + row)}{seat}": None for row in range(rows) for seat in range(1, seats + 1)}
        self.bookings = {}

    def is_taken(self, place, time):
        booking = self.places[place]
        return booking is not None and booking.blocks(time)

    def hold(self, user, places, time):
        if len(set(places)) < len(places) or any(place not in self.places for place in places):
            return "wrong"
        if any(self.is_taken(place, time) for place in places):
            return "taken"
        booking = Booking(user, places, time + self.minutes)
        for place in places:
            self.places[place] = booking
        key = f"H{len(self.bookings) + 1}"
        self.bookings[key] = booking
        return key

    def change(self, key, time, state):
        booking = self.bookings.get(key)
        if not booking or not booking.is_waiting(time):
            return False
        booking.state = state
        return True

    def pay(self, key, time):
        return self.change(key, time, "sold")

    def cancel(self, key, time):
        return self.change(key, time, "cancelled")

    def vacant(self, time):
        return sum(not self.is_taken(place, time) for place in self.places)

    def look(self, place, time):
        if not self.is_taken(place, time):
            return "free"
        booking = self.places[place]
        return "sold" if booking.state == "sold" else booking.user
```

## Java
```java
class Booking {
    enum State { HELD, SOLD, CANCELLED }

    final String user;
    private final int until;
    private State state = State.HELD;

    Booking(String user, int until) {
        this.user = user;
        this.until = until;
    }

    boolean isSold() { return state == State.SOLD; }
    boolean isWaiting(int time) { return state == State.HELD && time < until; }
    boolean blocks(int time) { return isSold() || isWaiting(time); }

    /** Only from waiting to something else. */
    boolean change(State next, int time) {
        if (!isWaiting(time)) return false;
        state = next;
        return true;
    }
}

class CinemaSeats {
    private final int rows, seats, minutes;
    /** The last booking of each place. Those that nobody ever wanted aren't here. */
    private final Map<String, Booking> places = new HashMap<>();
    private final List<Booking> bookings = new ArrayList<>();

    public CinemaSeats(int rows, int seats, int minutes) {
        this.rows = rows;
        this.seats = seats;
        this.minutes = minutes;
    }

    private boolean exists(String place) {
        int seat = place.matches("[A-Z][1-9]\\d{0,5}") ? Integer.parseInt(place.substring(1)) : 0;
        return seat >= 1 && seat <= seats && place.charAt(0) - 'A' < rows;
    }

    private boolean isTaken(String place, int time) {
        Booking booking = places.get(place);
        return booking != null && booking.blocks(time);
    }

    public String hold(String user, String[] wanted, int time) {
        List<String> list = Arrays.asList(wanted);
        if (new HashSet<>(list).size() < list.size() || !list.stream().allMatch(this::exists)) return "wrong";
        if (list.stream().anyMatch(place -> isTaken(place, time))) return "taken";
        Booking booking = new Booking(user, time + minutes);
        list.forEach(place -> places.put(place, booking));
        bookings.add(booking);
        return "H" + bookings.size();
    }

    private boolean change(String id, int time, Booking.State state) {
        int number = Integer.parseInt(id.substring(1));
        return number >= 1 && number <= bookings.size() && bookings.get(number - 1).change(state, time);
    }

    public boolean pay(String id, int time) { return change(id, time, Booking.State.SOLD); }
    public boolean cancel(String id, int time) { return change(id, time, Booking.State.CANCELLED); }

    public int vacant(int time) { return rows * seats - (int) places.keySet().stream().filter(place -> isTaken(place, time)).count(); }

    public String look(String place, int time) {
        if (!isTaken(place, time)) return "free";
        Booking booking = places.get(place);
        return booking.isSold() ? "sold" : booking.user;
    }
}
```

## Tests
```js
return [[3, 4, 5, 40], [5, 10, 8, 120], [10, 12, 15, 400], [26, 20, 10, 800]].map(([rows, seats, minutes, count]) => {
    let time = 0, made = 1;
    const place = (extra = 0) => `${String.fromCharCode(65 + r.int(0, rows - 1 + extra))}${r.int(1, seats + extra)}`;
    const later = () => time += r.pick([0, 0, 1, 1, 2, minutes - 1]);
    return [[rows, seats, minutes], callsOf(r, count, [
        [5, () => { made++; return `hold ${r.pick(['ann', 'bob', 'eve'])} [${r.many(r.int(1, 4), () => place(r.chance(0.03) && rows < 26 ? 1 : 0))}] ${later()}`; }],
        [3, () => `pay H${Math.max(1, Math.ceil(made * 0.6) - r.int(-4, 4))} ${later()}`], [1, () => `cancel H${Math.max(1, Math.ceil(made * 0.6) - r.int(-4, 4))} ${later()}`],
        [1, () => `vacant ${later()}`], [2, () => `look ${place()} ${later()}`]
    ])];
});
```
=====
# A Library That Lends Books
medium | Observer, Object-Oriented Programming
class LendingLibrary(int limit, int days, int fine)
add(string title) void
borrow(string member, string title, int day) string
bring(string member, string title, int day) string
pay(string member) int
available(string title) int

A library has several copies of each book. Everyone may have `limit` books at the same time, for `days` days each. Each day that a book is late costs `fine`.

- `add(title)`: one more copy. If people wait for this book, the first of them gets it reserved.
- `borrow(member, title, day)`: return the first of these that is true:
  - `unknown` if there never was a copy
  - `has` if the member has one of this title already
  - `fine` if the member has to pay a fine first
  - `limit` if the member has too many books
  - `ok` if a copy is reserved for the member, or is available. The member has it now
  - `waiting` otherwise. The member now waits at the end of the line, or stays at the same place if they wait already
- `bring(member, title, day)`: a book comes back. If it is late, the fine is added to what the member has to pay. If somebody waits for this title, the first one in the line gets the copy reserved, for as long as it takes, and you return their name. Otherwise return `none`. Return `wrong` if the member doesn't have this book.
- `pay(member)`: the member pays everything. Return how much that was.
- `available(title)`: how many copies are neither lent nor reserved.

A book that is borrowed on day 3 for 7 days isn't late on day 10, and one day late on day 11. Days never go back.

## Sample
[2, 7, 5]
add Emma
borrow ann Emma 0
borrow bob Emma 1
borrow cat Emma 1
available Emma
bring ann Emma 9
borrow ann Emma 9
pay ann
borrow cat Emma 9
borrow bob Emma 10
bring bob Emma 10
available Emma

## Checklist
- A title and its copies are not the same: who waits belongs to the title
- The rules for borrowing are checked in one place, in the order in which they are written
- A member has the books and the fine, and the library doesn't keep them in parallel maps
- How a fine is calculated could be changed without touching loans and lines
- `add` and `bring` give a copy to the next one in the same way, with the same code
- Who wants to know that a book is there could be told without `bring` knowing how

## Design
```mermaid
classDiagram
    class LendingLibrary {
        +borrow(member, title, day) String
        +bring(member, title, day) String
    }
    class Title {
        -int free
        -Queue~Member~ line
        -Set~Member~ reserved
        +giveBack() Optional~Member~
        +take(member) bool
    }
    class Member {
        -Map~Title, int~ loans
        -int fine
    }
    LendingLibrary "1" *-- "*" Title
    LendingLibrary "1" *-- "*" Member
    Member "*" --> "*" Title : has
    Title o-- Member : line
```

- **A copy has no class here**, because all copies of a title are the same. As soon as the library wants to know which one is damaged, `Copy` gets a number and its own state.
- **The line is an observer list**: whoever waits is told when a copy is there. Here it is one person, and the message is what `bring` returns.
- **Questions that often follow:** reservations that end after three days, members who may borrow more, and searching by author.

## Python
```python
from collections import deque


class Title:
    def __init__(self):
        self.free, self.line, self.reserved = 0, deque(), set()

    def come(self):
        """A copy is there. Returns who gets it."""
        if not self.line:
            self.free += 1
            return None
        following = self.line.popleft()
        self.reserved.add(following)
        return following

    def take(self, member):
        if member in self.reserved:
            self.reserved.remove(member)
            return True
        if self.free == 0:
            return False
        self.free -= 1
        return True


class Member:
    def __init__(self):
        self.loans, self.fine = {}, 0


class LendingLibrary:
    def __init__(self, limit, days, fine):
        self.limit, self.days, self.fine = limit, days, fine
        self.titles, self.members = {}, {}

    def add(self, title):
        self.titles.setdefault(title, Title()).come()

    def borrow(self, member, title, day):
        who = self.members.setdefault(member, Member())
        if title not in self.titles:
            return "unknown"
        if title in who.loans:
            return "has"
        if who.fine:
            return "fine"
        if len(who.loans) >= self.limit:
            return "limit"
        book = self.titles[title]
        if book.take(member):
            who.loans[title] = day + self.days
            return "ok"
        if member not in book.line:
            book.line.append(member)
        return "waiting"

    def bring(self, member, title, day):
        who = self.members.get(member)
        if not who or title not in who.loans:
            return "wrong"
        who.fine += max(0, day - who.loans.pop(title)) * self.fine
        return self.titles[title].come() or "none"

    def pay(self, member):
        who = self.members.setdefault(member, Member())
        paid, who.fine = who.fine, 0
        return paid

    def available(self, title):
        return self.titles[title].free if title in self.titles else 0
```

## Java
```java
class Title {
    private int free = 0;
    /** In the order in which they came, and nobody twice. */
    private final LinkedHashSet<String> line = new LinkedHashSet<>();
    private final Set<String> reserved = new HashSet<>();

    int free() { return free; }
    void waitFor(String member) { line.add(member); }

    /** A copy is there. Returns who gets it. */
    Optional<String> come() {
        Iterator<String> waiting = line.iterator();
        if (!waiting.hasNext()) {
            free++;
            return Optional.empty();
        }
        String next = waiting.next();
        waiting.remove();
        reserved.add(next);
        return Optional.of(next);
    }

    boolean take(String member) {
        if (reserved.remove(member)) return true;
        if (free == 0) return false;
        free--;
        return true;
    }
}

class Member {
    /** Until when the member may have each title. */
    final Map<String, Integer> loans = new HashMap<>();
    int fine = 0;
}

class LendingLibrary {
    private final int limit, days, finePerDay;
    private final Map<String, Title> titles = new HashMap<>();
    private final Map<String, Member> members = new HashMap<>();

    public LendingLibrary(int limit, int days, int fine) {
        this.limit = limit;
        this.days = days;
        finePerDay = fine;
    }

    private Member member(String name) { return members.computeIfAbsent(name, key -> new Member()); }

    public void add(String title) { titles.computeIfAbsent(title, name -> new Title()).come(); }

    public String borrow(String name, String title, int day) {
        Title book = titles.get(title);
        Member member = member(name);
        if (book == null) return "unknown";
        if (member.loans.containsKey(title)) return "has";
        if (member.fine > 0) return "fine";
        if (member.loans.size() >= limit) return "limit";
        if (!book.take(name)) {
            book.waitFor(name);
            return "waiting";
        }
        member.loans.put(title, day + days);
        return "ok";
    }

    public String bring(String name, String title, int day) {
        Member member = member(name);
        Integer until = member.loans.remove(title);
        if (until == null) return "wrong";
        member.fine += Math.max(0, day - until) * finePerDay;
        return titles.get(title).come().orElse("none");
    }

    public int pay(String name) {
        Member member = member(name);
        int paid = member.fine;
        member.fine = 0;
        return paid;
    }

    public int available(String title) { return titles.containsKey(title) ? titles.get(title).free() : 0; }
}
```

## Tests
```js
return [[3, 3, 40], [6, 5, 150], [15, 10, 500], [30, 12, 900]].map(([people, titles, count]) => {
    let day = 0;
    const who = () => `m${r.int(1, people)}`, title = () => `T${r.int(1, titles)}`, later = () => day += r.pick([0, 0, 0, 1, 2]);
    return [[r.int(1, 4), r.int(2, 20), r.int(1, 9)], callsOf(r, count, [
        [1, () => `add ${title()}`], [6, () => `borrow ${who()} ${title()} ${later()}`], [7, () => `bring ${who()} ${title()} ${later()}`], [3, () => `pay ${who()}`], [1, () => `available ${title()}`]
    ])];
});
```
=====
# Rooms of a Hotel
medium | Strategy, Object-Oriented Programming
class HotelRooms(int discount)
add(int number, string kind, int price) void
book(string guest, string kind, int start, int until) int
cancel(string guest, int number, int start) bool
available(string kind, int start, int until) int
bill(string guest) int

Write the bookings of a hotel. Days are numbers, and a guest who books from 3 until 5 sleeps there in the nights 3 and 4. On day 5, somebody else can come.

- `add(number, kind, price)`: a new room, such as 12, `double`, 80 for each night. No number comes twice.
- `book(guest, kind, start, until)`: books the cheapest room of this kind that is free in all of these nights, and of several, the one with the lowest number. Return its number, or `-1` if there is none.
- `cancel(guest, number, start)`: cancels the booking of this guest for this room that begins on this day. Return whether there was one.
- `available(kind, start, until)`: how many rooms of this kind are free in all of these nights.
- `bill(guest)`: what all bookings of the guest cost together. A booking of 7 nights or more is `discount` percent cheaper. Each booking is rounded down to a whole number.

It is always `start < until`.

## Sample
[10]
add 2 double 80
add 1 double 80
add 3 double 60
book ann double 1 4
book bob double 3 10
book cat double 4 5
available double 3 5
bill ann
bill bob
cancel bob 1 4
cancel bob 1 3
available double 3 5
book dan single 1 2

## Checklist
- Whether two bookings overlap is one comparison in one place
- A room knows its own bookings and answers whether it is free
- The price of a booking is calculated apart from finding a room
- Which room is chosen could be another rule, without changing rooms or bookings
- Another discount is a new rule, and not another `if` in `bill`
- Nothing stores a table of all days for all rooms

## Design
```mermaid
classDiagram
    class HotelRooms {
        +book(guest, kind, from, until) int
        +bill(guest) int
    }
    class Room {
        +number
        +kind
        +price
        +isFree(from, until) bool
    }
    class Booking {
        +guest
        +from
        +until
        +overlaps(from, until) bool
    }
    class Pricing {
        <<interface>>
        +price(room, booking) int
    }
    class LongStayDiscount
    HotelRooms "1" *-- "*" Room
    Room "1" *-- "*" Booking
    HotelRooms --> Pricing
    Pricing <|.. LongStayDiscount
```

- **Two bookings overlap** if each begins before the other ends: `a.from < b.until && b.from < a.until`. This one line replaces four cases that are easy to get wrong.
- **Pricing is a strategy**: weekends, seasons and members all change prices, and none of them changes rooms.
- **Questions that often follow:** two guests who book the last room at the same moment, overbooking on purpose, and rooms that are being repaired (that is a booking of the hotel itself).

## Python
```python
class Room:
    def __init__(self, number, kind, price):
        self.number, self.kind, self.price = number, kind, price
        self.bookings = []  # (guest, from, until)

    def is_free(self, start, end):
        return all(end <= since or until <= start for _, since, until in self.bookings)


class HotelRooms:
    def __init__(self, discount):
        self.discount = discount
        self.rooms = {}

    def add(self, number, kind, price):
        self.rooms[number] = Room(number, kind, price)

    def find(self, kind, start, end):
        return [room for room in self.rooms.values() if room.kind == kind and room.is_free(start, end)]

    def book(self, guest, kind, start, end):
        room = min(self.find(kind, start, end), key=lambda room: (room.price, room.number), default=None)
        if not room:
            return -1
        room.bookings.append((guest, start, end))
        return room.number

    def cancel(self, guest, number, start):
        room = self.rooms.get(number)
        for booking in room.bookings if room else []:
            if booking[:2] == (guest, start):
                room.bookings.remove(booking)
                return True
        return False

    def available(self, kind, start, end):
        return len(self.find(kind, start, end))

    def bill(self, guest):
        total = 0
        for room in self.rooms.values():
            for who, start, end in room.bookings:
                if who == guest:
                    price = room.price * (end - start)
                    total += price * (100 - self.discount) // 100 if end - start >= 7 else price
        return total
```

## Java
```java
record Booking(String guest, int from, int until) {
    boolean overlaps(int start, int end) { return from < end && start < until; }
    int nights() { return until - from; }
}

class Room {
    final int number, price;
    final String kind;
    final List<Booking> bookings = new ArrayList<>();

    Room(int number, String kind, int price) {
        this.number = number;
        this.kind = kind;
        this.price = price;
    }

    boolean isFree(int from, int until) { return bookings.stream().noneMatch(booking -> booking.overlaps(from, until)); }
}

interface Pricing {
    int price(Room room, Booking booking);
}

class LongStayDiscount implements Pricing {
    private static final int NIGHTS = 7;
    private final int percent;

    LongStayDiscount(int percent) { this.percent = percent; }

    @Override
    public int price(Room room, Booking booking) {
        int full = room.price * booking.nights();
        return booking.nights() < NIGHTS ? full : full * (100 - percent) / 100;
    }
}

class HotelRooms {
    private final Map<Integer, Room> rooms = new HashMap<>();
    private final Pricing pricing;

    public HotelRooms(int discount) { pricing = new LongStayDiscount(discount); }

    public void add(int number, String kind, int price) { rooms.put(number, new Room(number, kind, price)); }

    private Stream<Room> findFree(String kind, int from, int until) {
        return rooms.values().stream().filter(room -> room.kind.equals(kind) && room.isFree(from, until));
    }

    public int book(String guest, String kind, int from, int until) {
        Optional<Room> found = findFree(kind, from, until).min(Comparator.<Room>comparingInt(room -> room.price).thenComparingInt(room -> room.number));
        found.ifPresent(room -> room.bookings.add(new Booking(guest, from, until)));
        return found.map(room -> room.number).orElse(-1);
    }

    public boolean cancel(String guest, int number, int from) {
        Room room = rooms.get(number);
        return room != null && room.bookings.removeIf(booking -> booking.guest().equals(guest) && booking.from() == from);
    }

    public int available(String kind, int from, int until) { return (int) findFree(kind, from, until).count(); }

    public int bill(String guest) {
        return rooms.values().stream().flatMapToInt(room -> room.bookings.stream().filter(booking -> booking.guest().equals(guest)).mapToInt(booking -> pricing.price(room, booking))).sum();
    }
}
```

## Tests
```js
return [[4, 12, 40], [10, 30, 150], [25, 60, 500], [40, 200, 800]].map(([rooms, days, count]) => {
    const kinds = ['single', 'double', 'suite'], guest = () => `g${r.int(1, 8)}`, made = [];
    const nights = () => { const from = r.int(1, days); return `${from} ${from + r.pick([1, 2, 3, 5, 7, 9])}`; };
    return [[r.int(1, 30)], [...r.distinct(rooms, 1, 99).map(number => `add ${number} ${r.pick(kinds)} ${r.int(3, 9) * 10 + r.int(0, 1)}`), ...callsOf(r, count, [
        [6, () => { const [who, when] = [guest(), nights()]; made.push(`${who} ${r.int(1, 99)} ${when.split(' ')[0]}`); return `book ${who} ${r.pick(kinds)} ${when}`; }],
        [2, () => made.length > 0 ? `cancel ${r.pick(made)}` : null], [2, () => `available ${r.pick(kinds)} ${nights()}`], [1, () => `bill ${guest()}`]
    ])]];
});
```
=====
# Meeting Rooms of an Office
medium | Strategy, Object-Oriented Programming
class OfficeRooms(string[] rooms, int[] seats)
book(string title, int people, int start, int until) string
repeat(string title, int people, int start, int until, int every, int times) string
extend(string title, int until) bool
cancel(string title) bool
agenda(string room, int start, int until) string[]

An office has rooms with names, and `seats[i]` people fit into `rooms[i]`. A meeting from 10 until 12 and another one from 12 until 13 can be in the same room.

- `book(title, people, start, until)`: takes the room with the fewest seats in which all people fit, and which is free. Of several with as many seats, it is the one that comes first in `rooms`. Return its name, `none` if there is no such room, or `exists` if there is a meeting with this title.
- `repeat(title, people, start, until, every, times)`: the same for a meeting that takes place `times` times, always `every` later. All of them have to be in the same room. They never overlap each other.
- `extend(title, until)`: a meeting ends later. For one that repeats, `until` is the new end of the first time, and all others get as much longer. Return whether that is possible: there has to be such a meeting, the end has to be later than before, and the room has to be free, also between its own times. Otherwise nothing changes.
- `cancel(title)`: cancels all times of a meeting. Return whether there was one. The title can be used again.
- `agenda(room, start, until)`: all times that overlap with this part of the day, such as `standup:10-12`, sorted by their beginning.

## Sample
[["small", "large"], [4, 10]]
book chat 2 9 10
book chat 2 12 13
repeat standup 4 10 11 24 3
book review 3 34 36
extend chat 11
extend standup 12
agenda small 0 40
cancel chat
agenda large 0 40
book all 11 1 2

## Checklist
- A single meeting is one that repeats once, so there is only one way to book
- Which room is chosen is apart from whether a room is free
- Everything is checked before anything is changed, also in `extend`
- Times are objects with `overlaps`, and not two loose numbers that are passed everywhere
- Titles lead to their meeting directly, without searching all rooms
- Another rule, such as "on the same floor", would only change how a room is chosen

## Design
```mermaid
classDiagram
    class OfficeRooms {
        -Map~String, Meeting~ meetings
        +book(title, people, from, until) String
        +repeat(...) String
    }
    class Room {
        +name
        +seats
        +isFree(slots) bool
    }
    class Meeting {
        +title
        +room
        +slots
    }
    class Slot {
        +from
        +until
        +overlaps(other) bool
    }
    OfficeRooms "1" *-- "*" Room
    OfficeRooms "1" *-- "*" Meeting
    Meeting --> Room
    Meeting "1" *-- "1..*" Slot
```

- **`book` calls `repeat` with one time.** Special cases that turn out to be the general one are worth looking for.
- **`extend` takes the meeting out, tries the new times, and puts it back** if they don't fit. So a meeting never collides with itself as it was before.
- **Questions that often follow:** who is invited and free, time zones (store UTC, show local), and meetings that repeat forever (store the rule, and make the times only for the part that somebody looks at).

## Python
```python
class Meeting:
    def __init__(self, title, room, slots):
        self.title, self.room, self.slots = title, room, slots


def overlap(a, b):
    return a[0] < b[1] and b[0] < a[1]


class OfficeRooms:
    def __init__(self, rooms, seats):
        self.seats = dict(zip(rooms, seats))
        self.meetings = {}

    def is_free(self, room, slots, without=None):
        taken = [slot for m in self.meetings.values() if m.room == room and m is not without for slot in m.slots]
        return not any(overlap(slot, other) for slot in slots for other in taken)

    def book(self, title, people, start, end):
        return self.repeat(title, people, start, end, 0, 1)

    def repeat(self, title, people, start, end, every, times):
        if title in self.meetings:
            return "exists"
        slots = [(start + every * i, end + every * i) for i in range(times)]
        for room in sorted(self.seats, key=self.seats.get):  # keeps the order of those with as many
            if self.seats[room] >= people and self.is_free(room, slots):
                self.meetings[title] = Meeting(title, room, slots)
                return room
        return "none"

    def extend(self, title, end):
        meeting = self.meetings.get(title)
        if not meeting or end <= meeting.slots[0][1]:
            return False
        longer = end - meeting.slots[0][1]
        slots = [(since, until + longer) for since, until in meeting.slots]
        if any(overlap(a, b) for a, b in zip(slots, slots[1:])) or not self.is_free(meeting.room, slots, meeting):
            return False
        meeting.slots = slots
        return True

    def cancel(self, title):
        return self.meetings.pop(title, None) is not None

    def agenda(self, room, start, end):
        found = [(slot, m.title) for m in self.meetings.values() if m.room == room for slot in m.slots if overlap(slot, (start, end))]
        return [f"{title}:{since}-{until}" for (since, until), title in sorted(found)]
```

## Java
```java
record Slot(int from, int until) {
    boolean overlaps(Slot other) { return from < other.until && other.from < until; }
    Slot later(int by) { return new Slot(from + by, until + by); }
    Slot longer(int by) { return new Slot(from, until + by); }
}

class Room {
    final String name;
    final int seats;
    /** What is booked, by its beginning. Nothing in it overlaps. */
    final TreeMap<Integer, Slot> taken = new TreeMap<>();
    final Map<Slot, String> titles = new HashMap<>();

    Room(String name, int seats) {
        this.name = name;
        this.seats = seats;
    }

    boolean isFree(Slot slot) {
        Map.Entry<Integer, Slot> before = taken.lowerEntry(slot.until());
        return before == null || !before.getValue().overlaps(slot);
    }

    /** Takes all of them, or none. */
    boolean take(String title, List<Slot> slots) {
        for (int i = 0; i < slots.size(); i++) {
            if (!isFree(slots.get(i))) {
                release(slots.subList(0, i));
                return false;
            }
            taken.put(slots.get(i).from(), slots.get(i));
            titles.put(slots.get(i), title);
        }
        return true;
    }

    void release(List<Slot> slots) {
        for (Slot slot : slots) {
            taken.remove(slot.from());
            titles.remove(slot);
        }
    }
}

record Meeting(Room room, List<Slot> slots) {}

class OfficeRooms {
    private final Map<String, Room> rooms = new LinkedHashMap<>();
    private final Map<String, Meeting> meetings = new HashMap<>();

    public OfficeRooms(String[] rooms, int[] seats) {
        for (int i = 0; i < rooms.length; i++) this.rooms.put(rooms[i], new Room(rooms[i], seats[i]));
    }

    public String book(String title, int people, int from, int until) { return repeat(title, people, from, until, 0, 1); }

    public String repeat(String title, int people, int from, int until, int every, int times) {
        if (meetings.containsKey(title)) return "exists";
        List<Slot> slots = IntStream.range(0, times).mapToObj(i -> new Slot(from, until).later(i * every)).toList();
        Optional<Room> found = rooms.values().stream().filter(room -> room.seats >= people)
            .sorted(Comparator.comparingInt(room -> room.seats)).filter(room -> room.take(title, slots)).findFirst();
        found.ifPresent(room -> meetings.put(title, new Meeting(room, slots)));
        return found.map(room -> room.name).orElse("none");
    }

    public boolean extend(String title, int until) {
        Meeting meeting = meetings.get(title);
        if (meeting == null || until <= meeting.slots().get(0).until()) return false;
        int by = until - meeting.slots().get(0).until();
        List<Slot> slots = meeting.slots().stream().map(slot -> slot.longer(by)).toList();
        meeting.room().release(meeting.slots());
        if (!meeting.room().take(title, slots)) {
            meeting.room().take(title, meeting.slots());
            return false;
        }
        meetings.put(title, new Meeting(meeting.room(), slots));
        return true;
    }

    public boolean cancel(String title) {
        Meeting meeting = meetings.remove(title);
        if (meeting != null) meeting.room().release(meeting.slots());
        return meeting != null;
    }

    public String[] agenda(String name, int from, int until) {
        Room room = rooms.get(name);
        Slot part = new Slot(from, until);
        return room.taken.values().stream().filter(part::overlaps).map(slot -> room.titles.get(slot) + ":" + slot.from() + "-" + slot.until()).toArray(String[]::new);
    }
}
```

## Tests
```js
return [[2, 30, 40], [4, 80, 150], [8, 300, 400], [12, 800, 700]].map(([n, day, count]) => {
    const rooms = r.many(n, i => `r${i}`), title = () => `m${r.int(1, n * 5)}`;
    const when = () => { const from = r.int(0, day); return [from, from + r.int(1, 6)]; };
    return [[rooms, r.ints(n, 1, 6).map(seats => seats * 2)], callsOf(r, count, [
        [5, () => `book ${title()} ${r.int(1, 12)} ${when().join(' ')}`], [3, () => `repeat ${title()} ${r.int(1, 10)} ${when().join(' ')} ${r.int(6, 15)} ${r.int(2, 5)}`],
        [2, () => `extend ${title()} ${r.int(1, day)}`], [2, () => `cancel ${title()}`], [2, () => { const from = r.int(0, day); return `agenda ${r.pick(rooms)} ${from} ${from + r.int(5, 40)}`; }]
    ])];
});
```
=====
# Seats of a Train
medium | Observer, Object-Oriented Programming
class TrainSeats(string[] stations, int seats)
book(string passenger, string start, string to) int
cancel(string passenger) string[]
seat(string passenger) int
vacant(string start, string to) int

A train goes through `stations` in this order, and has the seats 1 to `seats`. If somebody gets off in the middle, somebody else can have the same seat from there on.

- `book(passenger, start, to)`: gives the passenger the seat with the lowest number that is free all the way from `start` to `to`. Return its number. If there is none, the passenger goes to the end of the waiting list, and you return `0`. Return `-1` if the train doesn't go this way, if a station is unknown, or if the passenger has a booking or waits already.
- `cancel(passenger)`: cancels a booking, or takes the passenger off the waiting list. If a seat becomes free, go through the waiting list once, from the front to the back: everyone for whom there is a seat now gets the one with the lowest number. Return the names of those, in this order. If nobody gets one, or there is no such passenger, return a list with only `nobody`.
- `seat(passenger)`: the seat, `0` for somebody who waits, and `-1` for anybody else.
- `vacant(start, to)`: how many seats are free all the way. It is `0` if the train doesn't go this way or a station is unknown.

## Sample
[["Pune", "Surat", "Delhi", "Agra"], 2]
book ann Pune Delhi
book bob Surat Agra
book cat Delhi Agra
book dan Pune Agra
book eve Pune Surat
vacant Pune Surat
book fay Agra Pune
cancel bob
cancel ann
cancel cat
seat dan
seat bob

## Checklist
- A booking is for a part of the way, and not for the whole train
- Whether a seat is free is asked in one place, for `book`, `cancel` and `vacant`
- Names of stations become positions once, at the edge of the class
- The waiting list is its own thing, and the rule who gets a seat is easy to change
- `cancel` uses the same way to give out seats as `book`
- It would be easy to add carriages or classes without writing everything again

## Design
```mermaid
classDiagram
    class TrainSeats {
        -List~Trip~ waiting
        +book(passenger, from, to) int
        +cancel(passenger) List
    }
    class Route {
        -Map~String, int~ positions
        +part(from, to) Optional~Part~
    }
    class Seat {
        +number
        -bits taken
        +isFree(part) bool
        +take(part)
        +release(part)
    }
    class Trip {
        +passenger
        +part
        +seat
    }
    TrainSeats *-- Route
    TrainSeats "1" *-- "*" Seat
    TrainSeats "1" *-- "*" Trip
    Trip --> Seat
```

- **The way between two stations next to each other is a section.** A trip takes some sections in a row, and a seat knows which of its sections are taken. With one bit for each section, `isFree` is a single operation.
- **The waiting list is told** when a seat becomes free, which is the idea of the Observer pattern. That people at the back can be luckier than those at the front is a decision, and worth saying aloud.
- **Questions that often follow:** seats that are only for some stations (quotas), next to each other for families, and several dates (one object of this class for each train and day).

## Python
```python
class TrainSeats:
    def __init__(self, stations, seats):
        self.positions = {name: i for i, name in enumerate(stations)}
        self.taken = [0] * seats  # one bit for each section
        self.trips = {}  # passenger: (bits, seat)
        self.waiting = {}  # passenger: bits

    def part(self, start, end):
        a, b = self.positions.get(start, -1), self.positions.get(end, -1)
        return (1 << b) - (1 << a) if 0 <= a < b else 0

    def give(self, passenger, bits):
        for i, taken in enumerate(self.taken):
            if not taken & bits:
                self.taken[i] |= bits
                self.trips[passenger] = (bits, i + 1)
                return i + 1
        return 0

    def book(self, passenger, start, end):
        bits = self.part(start, end)
        if not bits or self.seat(passenger) >= 0:
            return -1
        seat = self.give(passenger, bits)
        if not seat:
            self.waiting[passenger] = bits
        return seat

    def cancel(self, passenger):
        self.waiting.pop(passenger, None)
        if passenger not in self.trips:
            return ["nobody"]
        bits, seat = self.trips.pop(passenger)
        self.taken[seat - 1] &= ~bits
        lucky = [name for name, wanted in self.waiting.items() if self.give(name, wanted)]
        for name in lucky:
            del self.waiting[name]
        return lucky or ["nobody"]

    def seat(self, passenger):
        if passenger in self.trips:
            return self.trips[passenger][1]
        return 0 if passenger in self.waiting else -1

    def vacant(self, start, end):
        bits = self.part(start, end)
        return sum(not taken & bits for taken in self.taken) if bits else 0
```

## Java
```java
/** From one station to another, by their positions. */
record Part(int from, int to) {}

class Seat {
    final int number;
    /** A bit for each section between two stations. */
    private final BitSet taken = new BitSet();

    Seat(int number) { this.number = number; }

    boolean isFree(Part part) {
        int next = taken.nextSetBit(part.from());
        return next < 0 || next >= part.to();
    }

    void take(Part part) { taken.set(part.from(), part.to()); }
    void release(Part part) { taken.clear(part.from(), part.to()); }
}

record Trip(Part part, Seat seat) {}

class TrainSeats {
    private final List<String> stations;
    private final List<Seat> seats;
    private final Map<String, Trip> trips = new HashMap<>();
    private final Map<String, Part> waiting = new LinkedHashMap<>();

    public TrainSeats(String[] stations, int seats) {
        this.stations = List.of(stations);
        this.seats = IntStream.rangeClosed(1, seats).mapToObj(Seat::new).toList();
    }

    private Optional<Part> partOf(String from, String to) {
        Part part = new Part(stations.indexOf(from), stations.indexOf(to));
        return part.from() >= 0 && part.from() < part.to() ? Optional.of(part) : Optional.empty();
    }

    /** The one place where seats are given out. */
    private Optional<Seat> give(String passenger, Part part) {
        Optional<Seat> found = seats.stream().filter(seat -> seat.isFree(part)).findFirst();
        found.ifPresent(seat -> {
            seat.take(part);
            trips.put(passenger, new Trip(part, seat));
        });
        return found;
    }

    public int book(String passenger, String from, String to) {
        Optional<Part> part = partOf(from, to);
        if (part.isEmpty() || seat(passenger) >= 0) return -1;
        Optional<Seat> seat = give(passenger, part.get());
        if (seat.isEmpty()) waiting.put(passenger, part.get());
        return seat.map(found -> found.number).orElse(0);
    }

    public String[] cancel(String passenger) {
        waiting.remove(passenger);
        Trip trip = trips.remove(passenger);
        List<String> lucky = new ArrayList<>();
        if (trip != null) {
            trip.seat().release(trip.part());
            waiting.entrySet().removeIf(entry -> give(entry.getKey(), entry.getValue()).isPresent() && lucky.add(entry.getKey()));
        }
        return lucky.isEmpty() ? new String[] {"nobody"} : lucky.toArray(new String[0]);
    }

    public int seat(String passenger) {
        if (trips.containsKey(passenger)) return trips.get(passenger).seat().number;
        return waiting.containsKey(passenger) ? 0 : -1;
    }

    public int vacant(String from, String to) {
        return partOf(from, to).map(part -> (int) seats.stream().filter(seat -> seat.isFree(part)).count()).orElse(0);
    }
}
```

## Tests
```js
return [[4, 2, 40], [6, 5, 120], [12, 20, 500], [25, 30, 800]].map(([n, seats, count]) => {
    const stations = r.many(n, i => `S${i}`);
    const who = () => `p${r.int(1, seats * 4)}`;
    const way = () => {
        if(r.chance(0.04)) return r.pick(['S1 S0', 'S1 S1', 'X S1']);
        const [a, b] = r.rising(2, 0, n - 1);
        return `S${a} S${b}`;
    };
    return [[stations, seats], callsOf(r, count, [[6, () => `book ${who()} ${way()}`], [4, () => `cancel ${who()}`], [2, () => `seat ${who()}`], [2, () => `vacant ${way()}`]])];
});
```
