# Iterator: Walks Through a Playlist
easy | Object-Oriented Programming
class SongWalker()
add(string song, string artist) void
begin(string order) int
next(int walk) string
left(int walk) int

**What it is for.** Somebody wants to go through all things in a collection without knowing how they are stored. An iterator knows where it is, and gives the next one. There can be several at the same time, and different kinds for different orders.

```mermaid
classDiagram
    class Playlist {
        -songs
        +iterator(order) SongIterator
    }
    class SongIterator {
        <<interface>>
        +hasNext() bool
        +next() Song
    }
    class Forward
    class Backward
    class OfArtist
    Playlist ..> SongIterator : makes
    SongIterator <|.. Forward
    SongIterator <|.. Backward
    SongIterator <|.. OfArtist
```

**When to use it.** Nearly always, without noticing: every `for` loop over a collection uses one. Write your own for a tree, for pages that are loaded one by one, or for a list that never ends. In Python and JavaScript, a function with `yield` is an iterator.

### Your task

- `add(song, artist)`: a song at the end of the playlist.
- `begin(order)`: begins a walk through all songs that are there now. Songs that are added later don't belong to it. The order is `forward`, `backward`, or the name of an artist, which goes forward through the songs of this artist only. Return the number of the walk: 1 for the first one, then 2, and so on. No artist is called like the two orders.
- `next(walk)`: the next song of a walk, or `end`. The walks don't influence each other. The number is always one that exists.
- `left(walk)`: how many songs are still to come.

## Sample
[]
add Imagine lennon
add Help beatles
add Yesterday beatles
begin forward
begin backward
begin beatles
add Hello adele
next 1
next 2
next 3
left 3
next 2
next 3
next 3
left 1

## Checklist
- The playlist doesn't know where the walks are
- A walk doesn't show how songs are stored
- Another order needs one more iterator, and no change of `next`

## Design
Every walk is an object with a position. The playlist only makes it, and forgets it.

What happens if the collection changes during a walk? There are three answers: the walk sees the state from the beginning (ours), it sees the changes, or it fails, as the lists of Java do with a `ConcurrentModificationException`. It is good to decide this, and to say so.

## Python
```python
class Walk:
    def __init__(self, songs):
        self.songs, self.at = songs, 0

    def left(self):
        return len(self.songs) - self.at

    def next(self):
        if not self.left():
            return "end"
        self.at += 1
        return self.songs[self.at - 1]


class SongWalker:
    def __init__(self):
        self.songs, self.walks = [], []

    def add(self, song, artist):
        self.songs.append((song, artist))

    def begin(self, order):
        if order == "backward":
            songs = [song for song, _ in reversed(self.songs)]
        else:
            songs = [song for song, artist in self.songs if order in ("forward", artist)]
        self.walks.append(Walk(songs))
        return len(self.walks)

    def next(self, walk):
        return self.walks[walk - 1].next()

    def left(self, walk):
        return self.walks[walk - 1].left()
```

## Java
```java
record Song(String title, String artist) {}

/** Songs are only ever added at the end. So a walk needs no copy: it remembers how many there were. */
class Playlist {
    private final List<Song> songs = new ArrayList<>();

    void add(Song song) { songs.add(song); }

    private Iterator<Song> walk(int start, int end, int step) {
        return new Iterator<>() {
            private int at = start;

            public boolean hasNext() { return at != end; }

            public Song next() {
                at += step;
                return songs.get(at - step);
            }
        };
    }

    Iterator<Song> forward() { return walk(0, songs.size(), 1); }
    Iterator<Song> backward() { return walk(songs.size() - 1, -1, -1); }

    Iterator<Song> ofArtist(String artist) {
        return songs.stream().filter(song -> song.artist().equals(artist)).toList().iterator();
    }
}

class Walk {
    private final Iterator<Song> songs;
    private int left;

    Walk(Iterator<Song> songs, int left) {
        this.songs = songs;
        this.left = left;
    }

    int left() { return left; }

    String next() {
        if (!songs.hasNext()) return "end";
        left--;
        return songs.next().title();
    }
}

class SongWalker {
    private final Playlist playlist = new Playlist();
    private final List<Walk> walks = new ArrayList<>();

    public SongWalker() {}

    private Iterator<Song> iterator(String order) {
        return switch (order) {
            case "forward" -> playlist.forward();
            case "backward" -> playlist.backward();
            default -> playlist.ofArtist(order);
        };
    }

    public void add(String song, String artist) { playlist.add(new Song(song, artist)); }

    public int begin(String order) {
        int count = 0;
        for (Iterator<Song> songs = iterator(order); songs.hasNext(); songs.next()) count++;
        walks.add(new Walk(iterator(order), count));
        return walks.size();
    }

    public String next(int walk) { return walks.get(walk - 1).next(); }
    public int left(int walk) { return walks.get(walk - 1).left(); }
}
```

## Tests
```js
return [30, 120, 500].map(count => {
    let walks = 0, songs = 0;
    const walk = () => r.int(Math.max(1, walks - 4), walks);
    return [[], ['begin forward', 'next 1', ...callsOf(r, count, [[3, () => `add s${++songs} ${r.pick(['ann', 'bob', 'cat'])}`], [1, () => { walks++; return `begin ${r.pick(['forward', 'backward', 'ann', 'bob'])}`; }], [7, () => walks > 0 ? `next ${walk()}` : null], [2, () => walks > 0 ? `left ${walk()}` : null]])]];
});
```
=====
# Mediator: The Tower of an Airport
easy | Queue, Object-Oriented Programming
class AirportTower(int runways)
request(string plane) string
leave(string plane) string
busy() string[]
position(string plane) int

**What it is for.** Many objects have to agree with each other. If each one knows all others, ten of them have up to 90 connections. With a mediator, each one only knows the mediator, and the rules are in one place.

```mermaid
classDiagram
    class Tower {
        -runways
        -waiting
        +request(plane)
        +leave(plane)
    }
    class Plane {
        -Tower tower
        +land()
        +onRunway(number)
    }
    class Helicopter
    Plane --> Tower : asks
    Helicopter --> Tower : asks
    Tower --> Plane : answers
```

**When to use it.** For a chat room, for a form in which one field changes others, and for services that are coordinated by one. **When not to:** if the objects have little to do with each other. And a mediator easily becomes the class that knows everything.

### Your task

Pilots don't talk to each other. They talk to the tower. There are runways with the numbers 1 to `runways`.

- `request(plane)`: a plane wants to use a runway. Return `runway-` with the lowest number that is free, or `wait-` with its place in the waiting line, from 1 on. If the plane has a runway already, or if it waits, return the same kind of answer for how it is now.
- `leave(plane)`: a plane is done, or doesn't want to wait any more. If it had a runway, the first plane that waits gets it: return what the tower tells it, such as `B7:runway-2`. In all other cases, return `quiet`.
- `busy()`: the planes on the runways, sorted by the numbers of the runways.
- `position(plane)`: the place in the waiting line, `0` on a runway, and `-1` if the plane isn't here.

## Sample
[2]
request A1
request B7
request C3
request D4
request C3
leave C3
position D4
leave A1
busy
leave B7
leave B7
busy

## Checklist
- Planes don't know other planes
- The rule who gets a runway is only in the tower
- The tower doesn't do what belongs to a plane

## Design
The tower knows the runways and the waiting line. In our solution, planes are only names, because they do nothing themselves. In a program with real planes, `leave` would call `plane.onRunway(2)` instead of returning a text.

**Mediator or Observer?** With an observer, one object tells many, and doesn't care what they do. A mediator makes decisions between them. They are often used together: the planes send events, and the tower listens.

## Python
```python
class AirportTower:
    def __init__(self, runways):
        self.runways, self.waiting = [None] * runways, []

    def request(self, plane):
        if plane not in self.runways and plane not in self.waiting:
            if None in self.runways:
                self.runways[self.runways.index(None)] = plane
            else:
                self.waiting.append(plane)
        if plane in self.runways:
            return f"runway-{self.runways.index(plane) + 1}"
        return f"wait-{self.position(plane)}"

    def leave(self, plane):
        if plane in self.waiting:
            self.waiting.remove(plane)
        if plane not in self.runways:
            return "quiet"
        at = self.runways.index(plane)
        following = self.waiting.pop(0) if self.waiting else None
        self.runways[at] = following
        return f"{following}:runway-{at + 1}" if following else "quiet"

    def busy(self):
        return [plane for plane in self.runways if plane]

    def position(self, plane):
        if plane in self.runways:
            return 0
        return self.waiting.index(plane) + 1 if plane in self.waiting else -1
```

## Java
```java
class AirportTower {
    private final int runways;
    /** Who is on each runway. Free ones aren't in here. */
    private final TreeMap<Integer, String> busy = new TreeMap<>();
    private final List<String> waiting = new ArrayList<>();

    public AirportTower(int runways) { this.runways = runways; }

    private OptionalInt runwayOf(String plane) { return busy.entrySet().stream().filter(entry -> entry.getValue().equals(plane)).mapToInt(Map.Entry::getKey).findFirst(); }
    private OptionalInt freeRunway() { return IntStream.rangeClosed(1, runways).filter(number -> !busy.containsKey(number)).findFirst(); }

    public String request(String plane) {
        if (position(plane) < 0) {
            OptionalInt free = freeRunway();
            if (free.isPresent()) busy.put(free.getAsInt(), plane);
            else waiting.add(plane);
        }
        OptionalInt runway = runwayOf(plane);
        return runway.isPresent() ? "runway-" + runway.getAsInt() : "wait-" + position(plane);
    }

    public String leave(String plane) {
        waiting.remove(plane);
        OptionalInt runway = runwayOf(plane);
        if (runway.isEmpty()) return "quiet";
        busy.remove(runway.getAsInt());
        if (waiting.isEmpty()) return "quiet";
        String next = waiting.remove(0);
        busy.put(runway.getAsInt(), next);
        return next + ":runway-" + runway.getAsInt();
    }

    public String[] busy() { return busy.values().toArray(new String[0]); }

    public int position(String plane) {
        if (runwayOf(plane).isPresent()) return 0;
        int at = waiting.indexOf(plane);
        return at < 0 ? -1 : at + 1;
    }
}
```

## Tests
```js
return [[1, 25], [3, 100], [8, 400]].map(([runways, count]) => {
    const plane = () => `P${r.int(1, runways * 3 + 1)}`;
    return [[runways], callsOf(r, count, [[5, () => `request ${plane()}`], [4, () => `leave ${plane()}`], [1, () => 'busy'], [2, () => `position ${plane()}`]])];
});
```
=====
# Memento: Save Points of a Game
easy | Hash Table, Object-Oriented Programming
class SavePoints(int health)
hit(int points) int
find(string item) void
use(string item) bool
save(string name) bool
load(string name) bool
state() string

**What it is for.** The state of an object should be stored and brought back later, without showing its inside to others. The object itself makes a snapshot, the memento, and only it can read it. Whoever keeps the snapshots can't look into them.

```mermaid
classDiagram
    class Hero {
        -health
        -items
        +save() Memento
        +restore(memento)
    }
    class Memento {
        -health
        -items
    }
    class SaveSlots {
        -Map~String, Memento~ saved
    }
    Hero ..> Memento : makes and reads
    SaveSlots "1" o-- "*" Memento : keeps
```

**When to use it.** For saved games, for undo if the state is small, and for going back after a mistake. **When not to:** if the state is large and changes often. Then store the changes instead, as with Command.

### Your task

Write the hero of a game, who has some health at first and no items.

- `hit(points)`: the hero loses health, but never has less than 0. Return how much is left.
- `find(item)`: the hero has one more item. There can be several of the same kind.
- `use(item)`: one item of this kind is gone. Return `false` if there is none. An `apple` also gives 10 health, but not more than the hero had at the very beginning.
- `save(name)`: stores the state under this name. Return whether there was something with this name, which is replaced.
- `load(name)`: the hero is as at that time. Return `false`, and change nothing, if there is nothing with this name. It can be loaded again and again.
- `state()`: such as `70:apple*2,key*1`, with the items sorted by their names, or `70:-` without items.

## Sample
[100]
find key
find apple
hit 30
save door
use apple
use apple
hit 200
state
load door
state
use key
load door
state
load start
save door

## Checklist
- Whoever keeps the snapshots doesn't look into them
- A snapshot can't change: the items are a copy, also when it is loaded
- Another value of the hero is added in one class only

## Design
The hero makes the memento and reads it. `SavePoints` only has a map from names to mementos. So the hero can change its inside without anybody noticing.

**The trap** is the same as with Prototype: if the snapshot and the hero share one map of items, then using the key after loading also takes it out of the saved game. Copy it when you save **and** when you load, or make it immutable.

## Python
```python
class Hero:
    def __init__(self, health):
        self.best, self.health, self.items = health, health, {}

    def save(self):
        return self.health, tuple(self.items.items())

    def restore(self, memento):
        self.health, items = memento
        self.items = dict(items)


class SavePoints:
    def __init__(self, health):
        self.hero, self.saved = Hero(health), {}

    def hit(self, points):
        self.hero.health = max(0, self.hero.health - points)
        return self.hero.health

    def find(self, item):
        self.hero.items[item] = self.hero.items.get(item, 0) + 1

    def use(self, item):
        if not self.hero.items.get(item):
            return False
        self.hero.items[item] -= 1
        if item == "apple":
            self.hero.health = min(self.hero.best, self.hero.health + 10)
        return True

    def save(self, name):
        was_there = name in self.saved
        self.saved[name] = self.hero.save()
        return was_there

    def load(self, name):
        if name not in self.saved:
            return False
        self.hero.restore(self.saved[name])
        return True

    def state(self):
        items = ",".join(f"{item}*{count}" for item, count in sorted(self.hero.items.items()) if count)
        return f"{self.hero.health}:{items or '-'}"
```

## Java
```java
class Hero {
    /** Only the hero can read it. */
    static final class Memento {
        private final int health;
        private final Map<String, Integer> items;

        private Memento(Hero hero) {
            health = hero.health;
            items = Map.copyOf(hero.items);
        }
    }

    private final int maxHealth;
    private int health;
    private TreeMap<String, Integer> items = new TreeMap<>();

    Hero(int health) {
        maxHealth = health;
        this.health = health;
    }

    Memento save() { return new Memento(this); }

    void restore(Memento memento) {
        health = memento.health;
        items = new TreeMap<>(memento.items);
    }

    int hit(int points) { return health = Math.max(0, health - points); }
    void find(String item) { items.merge(item, 1, Integer::sum); }

    boolean use(String item) {
        if (!items.containsKey(item)) return false;
        items.computeIfPresent(item, (name, count) -> count == 1 ? null : count - 1);
        if (item.equals("apple")) health = Math.min(maxHealth, health + 10);
        return true;
    }

    @Override
    public String toString() {
        return health + ":" + (items.isEmpty() ? "-" : items.entrySet().stream().map(entry -> entry.getKey() + "*" + entry.getValue()).collect(Collectors.joining(",")));
    }
}

class SavePoints {
    private final Hero hero;
    private final Map<String, Hero.Memento> saved = new HashMap<>();

    public SavePoints(int health) { hero = new Hero(health); }

    public int hit(int points) { return hero.hit(points); }
    public void find(String item) { hero.find(item); }
    public boolean use(String item) { return hero.use(item); }
    public boolean save(String name) { return saved.put(name, hero.save()) != null; }

    public boolean load(String name) {
        if (!saved.containsKey(name)) return false;
        hero.restore(saved.get(name));
        return true;
    }

    public String state() { return hero.toString(); }
}
```

## Tests
```js
return [25, 100, 400].map(count => {
    const item = () => r.pick(['apple', 'apple', 'key', 'rope', 'map']), name = () => `s${r.int(1, 4)}`;
    return [[r.int(50, 200)], callsOf(r, count, [[2, () => `hit ${r.int(1, 30)}`], [4, () => `find ${item()}`], [3, () => `use ${item()}`], [1, () => `save ${name()}`], [1, () => `load ${name()}`], [2, () => 'state']])];
});
```
=====
# Observer: Alerts for Prices
easy | Hash Table, Object-Oriented Programming
class PriceAlerts()
watch(string user, string product, int below) void
ignore(string user, string product) bool
price(string product, int value) string[]
watchers(string product) int

**What it is for.** One object changes, and others want to know it. Instead of asking again and again, they register once, and the object calls all of them. It doesn't know who they are or what they do with it.

```mermaid
classDiagram
    class Product {
        -int price
        -List~Watcher~ watchers
        +attach(watcher)
        +detach(watcher)
        +setPrice(value)
    }
    class Watcher {
        <<interface>>
        +onPrice(product, before, now)
    }
    class MailWatcher
    class ChartWatcher
    Product "1" o-- "*" Watcher : tells
    Watcher <|.. MailWatcher
    Watcher <|.. ChartWatcher
```

**When to use it.** For events of all kinds: clicks on a page, messages in a chat, a new order that the kitchen, the storage and the customer want to know about. **When not to:** if the order of the calls matters, or if it has to be easy to see what happens next. And don't forget to unregister: a list of watchers that nobody needs any more is a common memory leak.

### Your task

- `watch(user, product, below)`: the user wants to know when the price falls below this value. A user has one alert for each product. A new one replaces the old one, and keeps its place.
- `ignore(user, product)`: the user doesn't want this any more. Return whether there was an alert.
- `price(product, value)`: a new price. Return all users who are told, in the order in which they began to watch. Somebody is told if the new price is below their value, and the last one wasn't. Before the first price of a product, no price counts as below anything. What a user is told depends only on the prices, and not on when they began to watch.
- `watchers(product)`: how many users watch it.

## Sample
[]
watch ann phone 500
watch bob phone 450
price phone 520
price phone 480
price phone 440
price phone 460
watch cat phone 470
price phone 430
ignore bob phone
ignore bob phone
price phone 600
price phone 100
watchers phone

## Checklist
- The product doesn't know what its watchers do
- Each watcher decides itself whether the change matters to it
- Registering and unregistering is possible at any time

## Design
The product tells every watcher the old and the new price, and each one decides. So another kind, such as "more than 10 percent cheaper", needs no change in the product.

**Push or pull?** We push the values along with the call. The other way is to only say "something has changed", and the watchers ask for what they need.

**In a large system**, a message broker does this: the one who sends and the ones who listen don't even run at the same time.

## Python
```python
class Product:
    def __init__(self):
        self.price, self.limits = float("inf"), {}


class PriceAlerts:
    def __init__(self):
        self.products = {}

    def find(self, product):
        return self.products.setdefault(product, Product())

    def watch(self, user, product, below):
        self.find(product).limits[user] = below

    def ignore(self, user, product):
        return self.find(product).limits.pop(user, None) is not None

    def price(self, product, value):
        found = self.find(product)
        before, found.price = found.price, value
        return [user for user, below in found.limits.items() if value < below <= before]

    def watchers(self, product):
        return len(self.find(product).limits)
```

## Java
```java
interface Watcher {
    /** Returns whether the user is told. */
    boolean onPrice(int before, int now);
}

record BelowWatcher(int below) implements Watcher {
    public boolean onPrice(int before, int now) { return now < below && before >= below; }
}

class Product {
    private int price = Integer.MAX_VALUE;
    private final Map<String, Watcher> watchers = new LinkedHashMap<>();

    void attach(String user, Watcher watcher) { watchers.put(user, watcher); }
    boolean detach(String user) { return watchers.remove(user) != null; }
    int count() { return watchers.size(); }

    List<String> setPrice(int value) {
        int before = price;
        price = value;
        return watchers.entrySet().stream().filter(entry -> entry.getValue().onPrice(before, value)).map(Map.Entry::getKey).toList();
    }
}

class PriceAlerts {
    private final Map<String, Product> products = new HashMap<>();

    public PriceAlerts() {}

    private Product find(String name) { return products.computeIfAbsent(name, key -> new Product()); }

    public void watch(String user, String product, int below) { find(product).attach(user, new BelowWatcher(below)); }
    public boolean ignore(String user, String product) { return find(product).detach(user); }
    public String[] price(String product, int value) { return find(product).setPrice(value).toArray(new String[0]); }
    public int watchers(String product) { return find(product).count(); }
}
```

## Tests
```js
return [[1, 30], [3, 120], [10, 500]].map(([products, count]) => {
    const product = () => `p${r.int(1, products)}`, user = () => `u${r.int(1, 8)}`;
    return [[], callsOf(r, count, [[4, () => `watch ${user()} ${product()} ${r.int(1, 99)}`], [1, () => `ignore ${user()} ${product()}`], [6, () => `price ${product()} ${r.int(1, 110)}`], [1, () => `watchers ${product()}`]])];
});
```
=====
# State: The Way of an Article
easy | Object-Oriented Programming
class ArticleFlow()
act(string action) bool
state() string
version() int
actions() string[]

**What it is for.** An object behaves differently depending on its state, and the same `if` with all states would be in every method. So each state becomes a class with these methods, and the object passes its calls on to the current one.

```mermaid
classDiagram
    class Article {
        -State state
        +act(action)
    }
    class State {
        <<interface>>
        +edit(article)
        +submit(article)
        +approve(article)
        +reject(article)
    }
    class Draft
    class Review
    class Published
    Article --> State
    State <|.. Draft
    State <|.. Review
    State <|.. Published
```

**When to use it.** For orders, documents, connections and games, if states differ in several methods. **When not to:** if there are two states and one method, or if the states only say where it goes next. A table does that with less code.

### Your task

An article is a `draft` at first, with the version 1.

| State | Action | New state |
|---|---|---|
| `draft` | `submit` | `review` |
| `draft` | `delete` | `deleted` |
| `review` | `approve` | `published` |
| `review` | `reject` | `draft` |
| `published` | `edit` | `draft`, and the version is one higher |
| `published` | `hide` | `hidden` |
| `hidden` | `show` | `published` |
| `hidden` | `delete` | `deleted` |

- `act(action)`: return `false`, and change nothing, if this isn't possible in the current state.
- `state()` and `version()`.
- `actions()`: what is possible now, sorted by the alphabet.

## Sample
[]
actions
act approve
act submit
act reject
act submit
act approve
state
act edit
version
actions
act delete
actions

## Checklist
- What is possible in a state is in one place
- No method asks for the state with a row of `if`
- Another state can be added without changing the others

## Design
This article only changes its state, so our solution is a table: each state has a map from actions to what comes next. That is a **state machine** as data, and `actions()` is for free.

As soon as states behave differently, for example if a draft can be seen only by its author and a published article by everyone, classes are worth it: `state.canSee(user)`.

**State or Strategy?** The diagram is the same. A strategy is chosen from outside and stays. States know each other, and change by themselves.

## Python
```python
FLOW = {
    "draft": {"submit": "review", "delete": "deleted"},
    "review": {"approve": "published", "reject": "draft"},
    "published": {"edit": "draft", "hide": "hidden"},
    "hidden": {"show": "published", "delete": "deleted"},
    "deleted": {},
}


class ArticleFlow:
    def __init__(self):
        self.now, self.number = "draft", 1

    def act(self, action):
        if action not in FLOW[self.now]:
            return False
        self.now = FLOW[self.now][action]
        self.number += action == "edit"
        return True

    def state(self):
        return self.now

    def version(self):
        return self.number

    def actions(self):
        return sorted(FLOW[self.now])
```

## Java
```java
enum State {
    DRAFT, REVIEW, PUBLISHED, HIDDEN, DELETED;

    private final TreeMap<String, State> next = new TreeMap<>();

    // The states have to exist before they can point to each other
    static {
        DRAFT.on("submit", REVIEW).on("delete", DELETED);
        REVIEW.on("approve", PUBLISHED).on("reject", DRAFT);
        PUBLISHED.on("edit", DRAFT).on("hide", HIDDEN);
        HIDDEN.on("show", PUBLISHED).on("delete", DELETED);
    }

    private State on(String action, State state) {
        next.put(action, state);
        return this;
    }

    Optional<State> after(String action) { return Optional.ofNullable(next.get(action)); }
    Set<String> actions() { return next.keySet(); }
}

class ArticleFlow {
    private State state = State.DRAFT;
    private int version = 1;

    public ArticleFlow() {}

    public boolean act(String action) {
        Optional<State> next = state.after(action);
        if (next.isEmpty()) return false;
        state = next.get();
        if (action.equals("edit")) version++;
        return true;
    }

    public String state() { return state.name().toLowerCase(); }
    public int version() { return version; }
    public String[] actions() { return state.actions().toArray(new String[0]); }
}
```

## Tests
```js
const actions = ['submit', 'approve', 'reject', 'edit', 'hide', 'show'];
return [25, 100, 300].map((count, i) => [[], callsOf(r, count, [[7, () => `act ${r.chance(i === 0 ? 0.1 : 0.005) ? 'delete' : r.pick(actions)}`], [2, () => 'state'], [1, () => 'version'], [1, () => 'actions']])]);
```
=====
# Strategy: Prices That Change Their Rule
easy | Object-Oriented Programming
class PriceRules(int price)
use(string rule) bool
total(int count) int
best(int count) string

**What it is for.** There are several ways to do the same thing, and one should be replaced by another while the program runs. Each way becomes a class with the same method. Whoever uses them has one, and doesn't know which.

```mermaid
classDiagram
    class Shop {
        -PriceRule rule
        +total(count) int
    }
    class PriceRule {
        <<interface>>
        +total(price, count) int
    }
    class Normal
    class HalfSecond
    class Bulk
    Shop --> PriceRule
    PriceRule <|.. Normal
    PriceRule <|.. HalfSecond
    PriceRule <|.. Bulk
```

**When to use it.** For prices, sorting, ways to pay, routes, and compression: whenever you see a `switch` over kinds that will grow. **When not to:** for two lines that never change. In many languages, a strategy is simply a function that you pass, such as the comparison for `sort`.

### Your task

A shop sells one thing for `price`, with one of these rules. At first, it is `normal`.

| Rule | What `count` pieces cost |
|---|---|
| `normal` | the full price for each |
| `pair` | every second piece costs half, rounded down |
| `bulk` | 20 percent less for all pieces if there are 10 or more, rounded down at the end |
| `free` | every fourth piece is free |

- `use(rule)`: return whether that is a change. An unknown rule changes nothing.
- `total(count)`: what so many pieces cost now.
- `best(count)`: the rule with which so many pieces would cost the least. Of several, it is the one that comes first in the table.

## Sample
[15]
total 4
use pair
use pair
total 4
use free
total 9
best 1
best 2
best 4
best 12
use cheap

## Checklist
- The shop has no `if` and no `switch` for the rules in `total`
- `best` uses the same rules, and doesn't calculate them again in another way
- Another rule is one more class, and one line in the list

## Design
The shop has one rule and asks it. `best` goes through all of them, which is only possible because they have the same method.

In Java, a rule with one method can be written as a lambda, as in our enum. A class of its own is better if a rule has values, such as the percentage, or needs a test for itself.

## Python
```python
RULES = {
    "normal": lambda price, count: price * count,
    "pair": lambda price, count: price * (count - count // 2) + price // 2 * (count // 2),
    "bulk": lambda price, count: price * count * 80 // 100 if count >= 10 else price * count,
    "free": lambda price, count: price * (count - count // 4),
}


class PriceRules:
    def __init__(self, price):
        self.price, self.rule = price, "normal"

    def use(self, rule):
        if rule not in RULES or rule == self.rule:
            return False
        self.rule = rule
        return True

    def total(self, count):
        return RULES[self.rule](self.price, count)

    def best(self, count):
        return min(RULES, key=lambda rule: RULES[rule](self.price, count))
```

## Java
```java
interface PriceRule {
    int total(int price, int count);
}

/** In the order in which the best one is looked for. */
enum Rule implements PriceRule {
    NORMAL((price, count) -> price * count),
    PAIR((price, count) -> price * (count - count / 2) + price / 2 * (count / 2)),
    BULK((price, count) -> count >= 10 ? price * count * 80 / 100 : price * count),
    FREE((price, count) -> price * (count - count / 4));

    private final PriceRule rule;

    Rule(PriceRule rule) { this.rule = rule; }

    public int total(int price, int count) { return rule.total(price, count); }

    static Optional<Rule> of(String name) { return Arrays.stream(values()).filter(rule -> rule.name().equalsIgnoreCase(name)).findFirst(); }
}

class PriceRules {
    private final int price;
    private Rule rule = Rule.NORMAL;

    public PriceRules(int price) { this.price = price; }

    public boolean use(String name) {
        Rule next = Rule.of(name).orElse(rule);
        boolean changes = next != rule;
        rule = next;
        return changes;
    }

    public int total(int count) { return rule.total(price, count); }
    public String best(int count) { return Arrays.stream(Rule.values()).min(Comparator.comparingInt(one -> one.total(price, count))).get().name().toLowerCase(); }
}
```

## Tests
```js
return [[7, 25], [1, 60], [99, 150], [250, 300]].map(([price, count]) => [[price], callsOf(r, count, [[2, () => `use ${r.pick(['normal', 'pair', 'bulk', 'free', 'cheap'])}`], [4, () => `total ${r.int(0, 30)}`], [2, () => `best ${r.int(0, 30)}`]])]);
```
=====
# Template Method: One Report in Three Formats
easy | String, Object-Oriented Programming
class ReportPrinter(string title)
add(string name, int amount) void
print(string format) string[]

**What it is for.** An algorithm always has the same steps in the same order, but some steps differ. The superclass has the method with the order, and calls the steps. Subclasses only write those that are different.

```mermaid
classDiagram
    class Report {
        <<abstract>>
        +print() List
        #head()* List
        #row(name, amount)* String
        #foot(total) List
    }
    Report <|-- TextReport
    Report <|-- CsvReport
    Report <|-- HtmlReport
```

**When to use it.** For frameworks, which call your code at the right moment: `setUp` and `tearDown` of a test, or the life of a component. This is called the Hollywood principle: don't call us, we call you. **When not to:** if the steps are combined freely. Subclasses depend strongly on their superclass, and a strategy is looser.

### Your task

A report has a title and rows with a name and an amount.

- `add(name, amount)`: one more row.
- `print(format)`: return the lines of the report.

| Format | Before the rows | Each row | After the rows |
|---|---|---|---|
| `text` | `==title==` | `name:amount` | `total:sum` |
| `csv` | `name,amount` | `name,amount` with its values | nothing |
| `html` | `<h1>title</h1>` and then `<ul>` | `<li>name:amount</li>` | `</ul>` and then `<b>sum</b>` |

If there are no rows, all formats leave out what comes after the rows, and have the line `empty` instead. In `text`, rows with an amount of 0 are left out, but they still count as rows.

## Sample
["sales"]
print text
add tea 20
add mugs 0
add coffee 35
print text
print csv
print html

## Checklist
- The order of the steps is written once
- A format only says what is different about it
- Steps that not everybody needs have a default, which does nothing

## Design
`print` in the superclass is the template. `head` and `row` have to be written by each format. `foot` and `shows` are **hooks**: they have a default, and only some formats change them. In Java, make the template `final`, so that nobody changes the order by mistake.

## Python
```python
class Report:
    def print(self, title, rows):
        lines = self.head(title)
        lines += [self.row(name, amount) for name, amount in rows if self.shows(amount)]
        return lines + (self.foot(sum(amount for _, amount in rows)) if rows else ["empty"])

    def shows(self, amount):
        return True

    def foot(self, total):
        return []


class TextReport(Report):
    def head(self, title):
        return [f"=={title}=="]

    def shows(self, amount):
        return amount != 0

    def row(self, name, amount):
        return f"{name}:{amount}"

    def foot(self, total):
        return [f"total:{total}"]


class CsvReport(Report):
    def head(self, title):
        return ["name,amount"]

    def row(self, name, amount):
        return f"{name},{amount}"


class HtmlReport(Report):
    def head(self, title):
        return [f"<h1>{title}</h1>", "<ul>"]

    def row(self, name, amount):
        return f"<li>{name}:{amount}</li>"

    def foot(self, total):
        return ["</ul>", f"<b>{total}</b>"]


class ReportPrinter:
    FORMATS = {"text": TextReport(), "csv": CsvReport(), "html": HtmlReport()}

    def __init__(self, title):
        self.title, self.rows = title, []

    def add(self, name, amount):
        self.rows.append((name, amount))

    def print(self, form):
        return self.FORMATS[form].print(self.title, self.rows)
```

## Java
```java
record Row(String name, int amount) {}

abstract class Report {
    /** The template: the order of the steps is the same for all. */
    final List<String> print(String title, List<Row> rows) {
        List<String> lines = new ArrayList<>(head(title));
        rows.stream().filter(this::shows).map(this::row).forEach(lines::add);
        lines.addAll(rows.isEmpty() ? List.of("empty") : foot(rows.stream().mapToInt(Row::amount).sum()));
        return lines;
    }

    protected abstract List<String> head(String title);
    protected abstract String row(Row row);

    // Not every format needs these
    protected boolean shows(Row row) { return true; }
    protected List<String> foot(int total) { return List.of(); }
}

class TextReport extends Report {
    protected List<String> head(String title) { return List.of("==" + title + "=="); }
    protected String row(Row row) { return row.name() + ":" + row.amount(); }
    @Override protected boolean shows(Row row) { return row.amount() != 0; }
    @Override protected List<String> foot(int total) { return List.of("total:" + total); }
}

class CsvReport extends Report {
    protected List<String> head(String title) { return List.of("name,amount"); }
    protected String row(Row row) { return row.name() + "," + row.amount(); }
}

class HtmlReport extends Report {
    protected List<String> head(String title) { return List.of("<h1>" + title + "</h1>", "<ul>"); }
    protected String row(Row row) { return "<li>" + row.name() + ":" + row.amount() + "</li>"; }
    @Override protected List<String> foot(int total) { return List.of("</ul>", "<b>" + total + "</b>"); }
}

class ReportPrinter {
    private static final Map<String, Report> FORMATS = Map.of("text", new TextReport(), "csv", new CsvReport(), "html", new HtmlReport());
    private final String title;
    private final List<Row> rows = new ArrayList<>();

    public ReportPrinter(String title) { this.title = title; }

    public void add(String name, int amount) { rows.add(new Row(name, amount)); }
    public String[] print(String format) { return FORMATS.get(format).print(title, rows).toArray(new String[0]); }
}
```

## Tests
```js
return [15, 50, 120].map((count, i) => [[['plan', 'july', 'x'][i]], ['print csv', 'print html', ...callsOf(r, count, [[3, () => `add ${r.text(r.int(1, 6))} ${r.pick([0, r.int(-50, 500), r.int(1, 99)])}`], [1, () => `print ${r.pick(['text', 'csv', 'html'])}`]])]]);
```
=====
# Visitor: New Questions for Old Shapes
medium | Tree, Object-Oriented Programming
class ShapeVisitor()
circle(int radius) int
rectangle(int width, int height) int
group(int[] parts) int
ask(int id, string question) int
text(int id) string

**What it is for.** There is a fixed set of classes, and again and again somebody needs a new operation on them. Instead of adding a method to each class every time, each class gets one method, `accept`, and every operation is a class of its own, with one method for each kind of object.

```mermaid
classDiagram
    class Shape {
        <<interface>>
        +accept(visitor)
    }
    class Visitor {
        <<interface>>
        +visitCircle(circle)
        +visitRectangle(rectangle)
        +visitGroup(group)
    }
    Shape <|.. Circle
    Shape <|.. Rectangle
    Shape <|.. Group
    Visitor <|.. Area
    Visitor <|.. Count
    Visitor <|.. Text
    Shape ..> Visitor : calls back
```

**When to use it.** For compilers, where the kinds of nodes are fixed and the operations grow: check, optimize, print. **When not to:** if new kinds come often, because each one needs a change in every visitor. Languages with `match` over sealed types, such as modern Java, Rust or Scala, hardly need it.

### Your task

Write shapes, and the questions about them. Each new shape gets an id: 1, then 2, and so on. In this problem, pi is 3.

- `circle(radius)` and `rectangle(width, height)`: return the id.
- `group(parts)`: a group of shapes that exist already. A shape can be in several groups, and groups can be in groups. Return its id.
- `ask(id, question)`: one of these. For a group, it is the sum for all of its parts, unless something else is said:
  - `area`: `3 * r * r`, or width times height
  - `border`: `2 * 3 * r`, or `2 * (width + height)`
  - `count`: how many circles and rectangles there are
  - `widest`: twice the radius, or the width, and for a group the largest of its parts
- `text(id)`: `C5` for a circle with the radius 5, `R3x4` for a rectangle, and for a group its parts in their order, such as `[C5,R3x4]`.

All ids exist, and no group is empty.

## Sample
[]
circle 5
rectangle 3 4
group [1,2]
group [3,2,2]
ask 1 area
ask 3 area
ask 4 border
ask 4 count
ask 4 widest
text 4

## Checklist
- The shapes don't know which questions there are
- Each question is in one class, for all kinds of shapes
- If there was another kind of shape, the compiler would show all places that need a change

## Design
`shape.accept(visitor)` calls `visitor.circle(this)` or one of the others. So two things decide which code runs, the kind of the shape and the kind of the visitor. That is called **double dispatch**, and most languages have no other way for it.

Our visitors return a value, which makes them short: three functions each. What a group does with the values of its parts belongs to the question too, since `widest` takes the largest, and the others add.

## Python
```python
class Circle:
    def __init__(self, radius):
        self.radius = radius

    def accept(self, visitor):
        return visitor.circle(self.radius)


class Rectangle:
    def __init__(self, width, height):
        self.width, self.height = width, height

    def accept(self, visitor):
        return visitor.rectangle(self.width, self.height)


class Group:
    def __init__(self, parts):
        self.parts = parts

    def accept(self, visitor):
        return visitor.group([part.accept(visitor) for part in self.parts])


class Visitor:
    def __init__(self, circle, rectangle, group=sum):
        self.circle, self.rectangle, self.group = circle, rectangle, group


QUESTIONS = {
    "area": Visitor(lambda r: 3 * r * r, lambda w, h: w * h),
    "border": Visitor(lambda r: 6 * r, lambda w, h: 2 * (w + h)),
    "count": Visitor(lambda r: 1, lambda w, h: 1),
    "widest": Visitor(lambda r: 2 * r, lambda w, h: w, max),
}
TEXT = Visitor(lambda r: f"C{r}", lambda w, h: f"R{w}x{h}", lambda parts: f"[{','.join(parts)}]")


class ShapeVisitor:
    def __init__(self):
        self.shapes = []

    def add(self, shape):
        self.shapes.append(shape)
        return len(self.shapes)

    def circle(self, radius):
        return self.add(Circle(radius))

    def rectangle(self, width, height):
        return self.add(Rectangle(width, height))

    def group(self, parts):
        return self.add(Group([self.shapes[number - 1] for number in parts]))

    def ask(self, number, question):
        return self.shapes[number - 1].accept(QUESTIONS[question])

    def text(self, number):
        return self.shapes[number - 1].accept(TEXT)
```

## Java
```java
interface Shape {
    <T> T accept(Visitor<T> visitor);
}

record Circle(int radius) implements Shape {
    public <T> T accept(Visitor<T> visitor) { return visitor.circle(this); }
}

record Rectangle(int width, int height) implements Shape {
    public <T> T accept(Visitor<T> visitor) { return visitor.rectangle(this); }
}

record Group(List<Shape> parts) implements Shape {
    public <T> T accept(Visitor<T> visitor) { return visitor.group(this); }
}

/** An operation on all kinds of shapes. */
interface Visitor<T> {
    T circle(Circle circle);
    T rectangle(Rectangle rectangle);
    T group(Group group);
}

/** For most questions, a group is the sum of its parts. */
abstract class SumVisitor implements Visitor<Integer> {
    public Integer group(Group group) { return group.parts().stream().mapToInt(part -> part.accept(this)).sum(); }
}

class Area extends SumVisitor {
    public Integer circle(Circle circle) { return 3 * circle.radius() * circle.radius(); }
    public Integer rectangle(Rectangle rectangle) { return rectangle.width() * rectangle.height(); }
}

class Border extends SumVisitor {
    public Integer circle(Circle circle) { return 6 * circle.radius(); }
    public Integer rectangle(Rectangle rectangle) { return 2 * (rectangle.width() + rectangle.height()); }
}

class Count extends SumVisitor {
    public Integer circle(Circle circle) { return 1; }
    public Integer rectangle(Rectangle rectangle) { return 1; }
}

class Widest implements Visitor<Integer> {
    public Integer circle(Circle circle) { return 2 * circle.radius(); }
    public Integer rectangle(Rectangle rectangle) { return rectangle.width(); }
    public Integer group(Group group) { return group.parts().stream().mapToInt(part -> part.accept(this)).max().getAsInt(); }
}

class Text implements Visitor<String> {
    public String circle(Circle circle) { return "C" + circle.radius(); }
    public String rectangle(Rectangle rectangle) { return "R" + rectangle.width() + "x" + rectangle.height(); }
    public String group(Group group) { return group.parts().stream().map(part -> part.accept(this)).collect(Collectors.joining(",", "[", "]")); }
}

class ShapeVisitor {
    private static final Map<String, Visitor<Integer>> QUESTIONS = Map.of("area", new Area(), "border", new Border(), "count", new Count(), "widest", new Widest());
    private final List<Shape> shapes = new ArrayList<>();

    public ShapeVisitor() {}

    private int add(Shape shape) {
        shapes.add(shape);
        return shapes.size();
    }

    private Shape shape(int id) { return shapes.get(id - 1); }

    public int circle(int radius) { return add(new Circle(radius)); }
    public int rectangle(int width, int height) { return add(new Rectangle(width, height)); }
    public int group(int[] parts) { return add(new Group(Arrays.stream(parts).mapToObj(this::shape).toList())); }
    public int ask(int id, String question) { return shape(id).accept(QUESTIONS.get(question)); }
    public String text(int id) { return shape(id).accept(new Text()); }
}
```

## Tests
```js
return [25, 80, 250].map(count => {
    const sizes = [0]; // how many single shapes each id has, so that texts stay short
    const id = () => r.int(1, sizes.length - 1);
    return [[], ['circle 2', ...(sizes.push(1), []), ...callsOf(r, count, [
        [2, () => { sizes.push(1); return `circle ${r.int(1, 30)}`; }], [2, () => { sizes.push(1); return `rectangle ${r.int(1, 30)} ${r.int(1, 30)}`; }],
        [3, () => { const parts = r.many(r.int(1, 4), id), size = parts.reduce((sum, part) => sum + sizes[part], 0); if(size > 40) return null; sizes.push(size); return `group [${parts}]`; }],
        [6, () => `ask ${id()} ${r.pick(['area', 'border', 'count', 'widest'])}`], [2, () => `text ${id()}`]
    ])]];
});
```
