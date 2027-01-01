# Decorator: Coffee With Extras
easy | Object-Oriented Programming
class CoffeeBar()
order(string drink) int
add(int id, string extra) bool
price(int id) int
name(int id) string

**What it is for.** An object should get more abilities while the program runs, in any combination. A decorator has the same interface as what it wraps. It passes each call on, and adds something before or after. And since a decorator looks like the original, it can be wrapped again.

```mermaid
classDiagram
    class Drink {
        <<interface>>
        +price() int
        +name() String
    }
    class Espresso
    class Extra {
        <<abstract>>
        -Drink inner
    }
    Drink <|.. Espresso
    Drink <|.. Extra
    Extra o-- Drink : wraps
    Extra <|-- Milk
    Extra <|-- Sugar
    Extra <|-- Large
```

**When to use it.** If subclasses for all combinations would be too many. The streams of Java work like this, and so does the middleware of a web server. **When not to:** if the order doesn't matter, and there is nothing but a sum. A list of extras is easier then.

### Your task

An `espresso` costs 50, a `tea` 30, and a `cocoa` 60. Extras can be added again and again:

| Extra | Name after that | Price after that |
|---|---|---|
| `milk` | `...+milk` | 10 more |
| `sugar` | `...+sugar` | 2 more |
| `large` | `large(...)` | one and a half times as much as all before it, rounded down |

- `order(drink)`: return its id, which is 1 for the first one, then 2, and so on. Return `-1` for an unknown drink, which uses no id.
- `add(id, extra)`: adds an extra to an order. Return `false` if there is no such order or extra.
- `price(id)`: what it costs now, or `-1`.
- `name(id)`: its name with all extras, such as `large(tea+milk)+sugar`, or `none`.

## Sample
[]
order espresso
add 1 milk
add 1 large
add 1 milk
price 1
name 1
order water
order tea
add 2 gold
name 2
price 3

## Checklist
- A drink with an extra can be used wherever a drink can
- Each extra only knows its own part of the price and of the name
- Extras don't know which drink or which other extras are inside

## Design
Each extra keeps the drink that it wraps. `price()` of `Large` asks what is inside for its price and calculates with it. That is why the order matters: milk before `large` gets more expensive, and milk after it doesn't.

Python has its own `@decorator`, which wraps a function in another one. This is the same idea for functions.

## Python
```python
class Plain:
    PRICES = {"espresso": 50, "tea": 30, "cocoa": 60}

    def __init__(self, title):
        self.title = title

    def price(self):
        return self.PRICES[self.title]

    def name(self):
        return self.title


class Milk:
    def __init__(self, inner):
        self.inner = inner

    def price(self):
        return self.inner.price() + 10

    def name(self):
        return self.inner.name() + "+milk"


class Sugar(Milk):
    def price(self):
        return self.inner.price() + 2

    def name(self):
        return self.inner.name() + "+sugar"


class Large(Milk):
    def price(self):
        return self.inner.price() * 3 // 2

    def name(self):
        return f"large({self.inner.name()})"


class CoffeeBar:
    EXTRAS = {"milk": Milk, "sugar": Sugar, "large": Large}

    def __init__(self):
        self.drinks = {}

    def order(self, drink):
        if drink not in Plain.PRICES:
            return -1
        self.drinks[len(self.drinks) + 1] = Plain(drink)
        return len(self.drinks)

    def add(self, number, extra):
        if number not in self.drinks or extra not in self.EXTRAS:
            return False
        self.drinks[number] = self.EXTRAS[extra](self.drinks[number])
        return True

    def price(self, number):
        return self.drinks[number].price() if number in self.drinks else -1

    def name(self, number):
        return self.drinks[number].name() if number in self.drinks else "none"
```

## Java
```java
interface Drink {
    int price();
    String name();
}

record Plain(String name, int price) implements Drink {}

/** Is a drink, and has one. */
abstract class Extra implements Drink {
    protected final Drink inner;

    Extra(Drink inner) { this.inner = inner; }
}

class Milk extends Extra {
    Milk(Drink inner) { super(inner); }

    public int price() { return inner.price() + 10; }
    public String name() { return inner.name() + "+milk"; }
}

class Sugar extends Extra {
    Sugar(Drink inner) { super(inner); }

    public int price() { return inner.price() + 2; }
    public String name() { return inner.name() + "+sugar"; }
}

class Large extends Extra {
    Large(Drink inner) { super(inner); }

    public int price() { return inner.price() * 3 / 2; }
    public String name() { return "large(" + inner.name() + ")"; }
}

class CoffeeBar {
    private static final Map<String, Integer> PRICES = Map.of("espresso", 50, "tea", 30, "cocoa", 60);
    private final List<Drink> drinks = new ArrayList<>();

    public CoffeeBar() {}

    private boolean exists(int id) { return id >= 1 && id <= drinks.size(); }

    public int order(String drink) {
        if (!PRICES.containsKey(drink)) return -1;
        drinks.add(new Plain(drink, PRICES.get(drink)));
        return drinks.size();
    }

    public boolean add(int id, String extra) {
        if (!exists(id)) return false;
        Drink inner = drinks.get(id - 1);
        Drink wrapped = switch (extra) {
            case "milk" -> new Milk(inner);
            case "sugar" -> new Sugar(inner);
            case "large" -> new Large(inner);
            default -> inner;
        };
        drinks.set(id - 1, wrapped);
        return wrapped != inner;
    }

    public int price(int id) { return exists(id) ? drinks.get(id - 1).price() : -1; }
    public String name(int id) { return exists(id) ? drinks.get(id - 1).name() : "none"; }
}
```

## Tests
```js
return [25, 100, 300].map(count => {
    let made = 0;
    const id = () => r.int(Math.max(1, made - 4), made + (r.chance(0.1) ? 1 : 0));
    return [[], callsOf(r, count, [[2, () => { const drink = r.pick(['espresso', 'tea', 'cocoa', 'espresso', 'water']); if(drink !== 'water') made++; return `order ${drink}`; }], [6, () => `add ${id()} ${r.pick(['milk', 'sugar', 'large', 'milk', 'sugar', 'gold'])}`], [3, () => `price ${id()}`], [2, () => `name ${id()}`]])];
});
```
=====
# Facade: One Button for the Cinema
easy | Object-Oriented Programming
class HomeCinema()
light(int percent) void
watch(string film) string[]
pause() string[]
stop() string[]

**What it is for.** A task needs many classes that have to be used in the right order. A facade is one class with a few simple methods that does all of this. Those who need more can still use the classes behind it.

```mermaid
classDiagram
    class HomeCinema {
        +watch(film)
        +pause()
        +stop()
    }
    class Light
    class Screen
    class Sound
    class Player
    HomeCinema --> Light
    HomeCinema --> Screen
    HomeCinema --> Sound
    HomeCinema --> Player
```

**When to use it.** In front of a complicated library, or as the entrance to a part of your own program, so that the other parts don't depend on its inside. **When not to:** if it only passes calls on one by one. And watch out that it doesn't grow into a class that does everything.

### Your task

There are a light, which is at 100 percent at first, a screen and a sound system, which are off, and a player, which plays nothing. Each method of your facade returns what it had to do, in this order, and leaves out what isn't necessary:

- `watch(film)`: `light:10` if it isn't at 10 yet, `screen:on` and `sound:on` if they are off, and then `play:` with the film. If this film is paused, it is `resume:` with the film. If it is playing already, there is nothing to do.
- `pause()`: if a film is playing, `pause:` with the film, and then `light:50` if the light is darker than that. Otherwise nothing.
- `stop()`: `stop:` with the film if one is playing or paused, `sound:off` and `screen:off` if they are on, and `light:` with the percentage that it had before the first `watch` since the last `stop`, if it isn't that now.
- `light(percent)`: somebody uses the switch on the wall. If this happens between `watch` and `stop`, the light still goes back to what it was before.

## Sample
[]
stop
light 70
watch Up
watch Up
pause
watch Up
light 10
watch Jaws
stop
watch Up

## Checklist
- Each device is its own class and knows its state
- The facade knows the order, and nothing about the inside of the devices
- "Only if necessary" isn't repeated for every device in every method

## Design
The devices answer whether something has changed, and the facade writes that down. So `watch` reads like the instructions for the evening, without an `if` in every line.

**Facade or Mediator?** A facade makes something easier for those outside, and the devices don't know it. With a mediator, the parts talk to each other through it, and all of them know it.

## Python
```python
class HomeCinema:
    def __init__(self):
        self.state = {"light": 100, "screen": "off", "sound": "off"}
        self.film, self.is_playing, self.before = None, False, None

    def set(self, device, value):
        """What had to be done: one line, or none."""
        if self.state[device] == value:
            return []
        self.state[device] = value
        return [f"{device}:{value}"]

    def light(self, percent):
        self.set("light", percent)

    def watch(self, film):
        if self.before is None:
            self.before = self.state["light"]
        done = self.set("light", 10) + self.set("screen", "on") + self.set("sound", "on")
        if self.film != film:
            done.append(f"play:{film}")
        elif not self.is_playing:
            done.append(f"resume:{film}")
        self.film, self.is_playing = film, True
        return done

    def pause(self):
        if not self.is_playing:
            return []
        self.is_playing = False
        return [f"pause:{self.film}"] + self.set("light", max(50, self.state["light"]))

    def stop(self):
        done = [f"stop:{self.film}"] if self.film else []
        self.film, self.is_playing = None, False
        done += self.set("sound", "off") + self.set("screen", "off")
        if self.before is not None:
            done += self.set("light", self.before)
            self.before = None
        return done
```

## Java
```java
/** Something with one setting. */
class Device {
    private final String name;
    private String value;

    Device(String name, String value) {
        this.name = name;
        this.value = value;
    }

    String value() { return value; }

    /** What was done, if anything was necessary. */
    Stream<String> set(String next) {
        if (next.equals(value)) return Stream.empty();
        value = next;
        return Stream.of(name + ":" + next);
    }
}

class Player {
    private String film;
    private boolean isPlaying = false;

    Stream<String> play(String next) {
        String action = !next.equals(film) ? "play:" : isPlaying ? null : "resume:";
        film = next;
        isPlaying = true;
        return action == null ? Stream.empty() : Stream.of(action + film);
    }

    Stream<String> pause() {
        if (!isPlaying) return Stream.empty();
        isPlaying = false;
        return Stream.of("pause:" + film);
    }

    Stream<String> stop() {
        String stopped = film;
        film = null;
        isPlaying = false;
        return stopped == null ? Stream.empty() : Stream.of("stop:" + stopped);
    }

    boolean isPlaying() { return isPlaying; }
}

class HomeCinema {
    private final Device light = new Device("light", "100"), screen = new Device("screen", "off"), sound = new Device("sound", "off");
    private final Player player = new Player();
    private String lightBefore;

    public HomeCinema() {}

    @SafeVarargs
    private static String[] list(Stream<String>... steps) { return Arrays.stream(steps).flatMap(step -> step).toArray(String[]::new); }

    public void light(int percent) { light.set(String.valueOf(percent)); }

    public String[] watch(String film) {
        if (lightBefore == null) lightBefore = light.value();
        return list(light.set("10"), screen.set("on"), sound.set("on"), player.play(film));
    }

    public String[] pause() {
        if (!player.isPlaying()) return new String[0];
        return list(player.pause(), light.set(String.valueOf(Math.max(50, Integer.parseInt(light.value())))));
    }

    public String[] stop() {
        String back = lightBefore == null ? light.value() : lightBefore;
        lightBefore = null;
        return list(player.stop(), sound.set("off"), screen.set("off"), light.set(back));
    }
}
```

## Tests
```js
return [20, 80, 300].map(count => [[], callsOf(r, count, [[2, () => `light ${r.pick([0, 10, 30, 50, 80, 100])}`], [4, () => `watch ${r.pick(['Up', 'Jaws', 'Heat'])}`], [3, () => 'pause'], [2, () => 'stop']])]);
```
=====
# Flyweight: A Forest in Little Memory
easy | Hash Table, Object-Oriented Programming
class ForestMap()
plant(int x, int y, string kind, string color) bool
cut(int x, int y) bool
look(int x, int y) string
kinds() int
trees() int

**What it is for.** There are so many objects that they don't fit into memory, and most of what they store is the same. So the part that is the same is taken out into few shared objects, and each of the many objects only keeps what is its own.

```mermaid
classDiagram
    class Forest {
        -Map~Place, TreeKind~ trees
        +plant(x, y, kind, color)
    }
    class KindFactory {
        -Map kinds
        +get(name, color) TreeKind
    }
    class TreeKind {
        +name
        +color
        +picture
    }
    Forest --> KindFactory
    KindFactory "1" o-- "*" TreeKind
    Forest "*" --> "1" TreeKind : shares
```

**When to use it.** For the letters of a text, the trees of a game, or the tiles of a map. Java shares small `Integer` objects and strings in the same way. Shared objects must not change, because a change would be seen everywhere. **When not to:** if there are only a few thousand objects. Measure first.

### Your task

Write a forest in which a kind of tree, which would have a large picture in a real game, exists only once.

- `plant(x, y, kind, color)`: a tree at this place. Return `false` if there is one already.
- `cut(x, y)`: return whether there was a tree.
- `look(x, y)`: such as `oak-green`, or `none`.
- `kinds()`: how many kind objects there are. Each pair of a name and a color is one. Those that no tree uses any more are removed.
- `trees()`: how many trees there are.

## Sample
[]
plant 1 1 oak green
plant 1 2 oak green
plant 2 2 oak red
plant 2 2 fir green
kinds
trees
cut 2 2
cut 2 2
kinds
look 1 2
look 2 2

## Checklist
- The place is stored for each tree, and the rest only once for each kind
- Kinds are only made in one place, which looks first whether there is one
- A shared object has nothing that can change

## Design
What is shared is called the **intrinsic** state: name, color and picture. What belongs to a single tree, its place, is the **extrinsic** state, and it stays outside. With a million trees and ten kinds, there are a million places and ten pictures.

Here, each kind also counts its trees, so that it can be removed. Most programs don't do this, and simply keep all kinds.

## Python
```python
class TreeKind:
    def __init__(self, name, color):
        self.name, self.color = name, color

    def __str__(self):
        return f"{self.name}-{self.color}"


class ForestMap:
    def __init__(self):
        self.places = {}
        self.shared = {}  # (name, color): [kind, how many trees]

    def plant(self, x, y, kind, color):
        if (x, y) in self.places:
            return False
        entry = self.shared.setdefault((kind, color), [TreeKind(kind, color), 0])
        entry[1] += 1
        self.places[x, y] = entry[0]
        return True

    def cut(self, x, y):
        kind = self.places.pop((x, y), None)
        if not kind:
            return False
        entry = self.shared[kind.name, kind.color]
        entry[1] -= 1
        if not entry[1]:
            del self.shared[kind.name, kind.color]
        return True

    def look(self, x, y):
        return str(self.places.get((x, y), "none"))

    def kinds(self):
        return len(self.shared)

    def trees(self):
        return len(self.places)
```

## Java
```java
/** Shared by all trees that look the same. It can't change. */
record TreeKind(String name, String color) {
    @Override
    public String toString() { return name + "-" + color; }
}

/** Gives the same object for the same kind, as long as somebody uses it. */
class KindFactory {
    private final Map<String, TreeKind> kinds = new HashMap<>();
    private final Map<TreeKind, Integer> uses = new HashMap<>();

    TreeKind get(String name, String color) {
        TreeKind kind = kinds.computeIfAbsent(name + "-" + color, key -> new TreeKind(name, color));
        uses.merge(kind, 1, Integer::sum);
        return kind;
    }

    void release(TreeKind kind) {
        if (uses.merge(kind, -1, Integer::sum) > 0) return;
        uses.remove(kind);
        kinds.remove(kind.toString());
    }

    int size() { return kinds.size(); }
}

record Place(int x, int y) {}

class ForestMap {
    private final KindFactory factory = new KindFactory();
    private final Map<Place, TreeKind> trees = new HashMap<>();

    public ForestMap() {}

    public boolean plant(int x, int y, String kind, String color) {
        Place place = new Place(x, y);
        if (trees.containsKey(place)) return false;
        trees.put(place, factory.get(kind, color));
        return true;
    }

    public boolean cut(int x, int y) {
        TreeKind kind = trees.remove(new Place(x, y));
        if (kind != null) factory.release(kind);
        return kind != null;
    }

    public String look(int x, int y) {
        TreeKind kind = trees.get(new Place(x, y));
        return kind == null ? "none" : kind.toString();
    }

    public int kinds() { return factory.size(); }
    public int trees() { return trees.size(); }
}
```

## Tests
```js
return [[2, 25], [5, 120], [15, 600]].map(([size, count]) => {
    const place = () => `${r.int(0, size)} ${r.int(0, size)}`;
    return [[], callsOf(r, count, [[5, () => `plant ${place()} ${r.pick(['oak', 'fir', 'elm'])} ${r.pick(['green', 'red', 'gold'])}`], [3, () => `cut ${place()}`], [2, () => `look ${place()}`], [1, () => 'kinds'], [1, () => 'trees']])];
});
```
=====
# Proxy: Pictures That Load Late
easy | Object-Oriented Programming
class PictureGallery(string[] names, int[] sizes)
size(string name) int
open(string user, string name) string
allow(string user) bool
loaded() int
unload(string name) bool

**What it is for.** A proxy has the same interface as another object, and stands in front of it. It decides whether and when a call goes through: it makes the real object only when it is needed, asks for permission, remembers answers, or sends the call to another computer.

```mermaid
classDiagram
    class Picture {
        <<interface>>
        +size() int
        +open(user) String
    }
    class RealPicture {
        -pixels
    }
    class PictureProxy {
        -RealPicture real
    }
    Picture <|.. RealPicture
    Picture <|.. PictureProxy
    PictureProxy --> RealPicture : makes when needed
```

**When to use it.** For objects that are expensive to make, for access rights, and for caches. Many frameworks make proxies for you: an ORM loads the orders of a user only when you look at them. **When not to:** if nobody expects that a simple call takes a second. A proxy hides this.

### Your task

A gallery has the pictures `names[i]` with `sizes[i]` megabytes. Loading one from the disk is slow.

- `size(name)`: the size of a picture, or `-1`. This doesn't load it.
- `allow(user)`: the user may open pictures now. Return whether that is new.
- `open(user, name)`: return the first of these that is true: `forbidden` if the user isn't allowed to, `none` if there is no such picture, `loaded` if it had to be loaded for this, and `shown` if it was loaded already.
- `loaded()`: how many megabytes of pictures are loaded now.
- `unload(name)`: removes a picture from memory. It can be loaded again. Return whether it was loaded.

## Sample
[["sea", "hill"], [4, 9]]
size sea
loaded
open ann sea
allow ann
open ann sea
open ann sea
open ann moon
loaded
unload sea
unload sea
open ann sea

## Checklist
- The gallery doesn't know whether a picture is loaded: the proxy takes care of that
- Nothing is loaded for an answer that is known without it
- The real picture knows nothing of users and permissions

## Design
This proxy does two things: it loads late (a **virtual** proxy) and asks for rights (a **protection** proxy). In larger programs, make two proxies, one around the other. They have the same interface, so nobody notices.

**Proxy or Decorator?** They look the same in code. A decorator adds something, and whoever uses it builds the layers. A proxy controls the access, and usually makes its object itself.

## Python
```python
class RealPicture:
    def __init__(self, size):
        self.pixels = size  # slow in a real program


class PictureProxy:
    def __init__(self, size):
        self.size, self.real = size, None

    def open(self):
        if self.real:
            return "shown"
        self.real = RealPicture(self.size)
        return "loaded"

    def unload(self):
        was_loaded = self.real is not None
        self.real = None
        return was_loaded


class PictureGallery:
    def __init__(self, names, sizes):
        self.pictures = {name: PictureProxy(size) for name, size in zip(names, sizes)}
        self.users = set()

    def size(self, name):
        return self.pictures[name].size if name in self.pictures else -1

    def open(self, user, name):
        if user not in self.users:
            return "forbidden"
        return self.pictures[name].open() if name in self.pictures else "none"

    def allow(self, user):
        is_new = user not in self.users
        self.users.add(user)
        return is_new

    def loaded(self):
        return sum(picture.size for picture in self.pictures.values() if picture.real)

    def unload(self, name):
        return name in self.pictures and self.pictures[name].unload()
```

## Java
```java
interface Picture {
    int size();
    String open(String user);
}

class RealPicture implements Picture {
    private final int size;

    RealPicture(int size) { this.size = size; } // slow in a real program

    public int size() { return size; }
    public String open(String user) { return "shown"; }
}

class PictureProxy implements Picture {
    private final int size;
    private final Set<String> allowed;
    private RealPicture real;

    PictureProxy(int size, Set<String> allowed) {
        this.size = size;
        this.allowed = allowed;
    }

    public int size() { return size; }
    boolean isLoaded() { return real != null; }

    public String open(String user) {
        if (!allowed.contains(user)) return "forbidden";
        if (isLoaded()) return real.open(user);
        real = new RealPicture(size);
        return "loaded";
    }

    boolean unload() {
        boolean wasLoaded = isLoaded();
        real = null;
        return wasLoaded;
    }
}

class PictureGallery {
    private final Map<String, PictureProxy> pictures = new HashMap<>();
    private final Set<String> allowed = new HashSet<>();

    public PictureGallery(String[] names, int[] sizes) {
        for (int i = 0; i < names.length; i++) pictures.put(names[i], new PictureProxy(sizes[i], allowed));
    }

    public int size(String name) { return pictures.containsKey(name) ? pictures.get(name).size() : -1; }

    public String open(String user, String name) {
        if (!pictures.containsKey(name)) return allowed.contains(user) ? "none" : "forbidden";
        return pictures.get(name).open(user);
    }

    public boolean allow(String user) { return allowed.add(user); }
    public int loaded() { return pictures.values().stream().filter(PictureProxy::isLoaded).mapToInt(PictureProxy::size).sum(); }
    public boolean unload(String name) { return pictures.containsKey(name) && pictures.get(name).unload(); }
}
```

## Tests
```js
return [[2, 25], [8, 100], [40, 400]].map(([n, count]) => {
    const name = () => `p${r.int(1, n + (r.chance(0.1) ? 1 : 0))}`, user = () => `u${r.int(1, 6)}`;
    return [[r.many(n, i => `p${i + 1}`), r.ints(n, 1, 90)], callsOf(r, count, [[2, () => `size ${name()}`], [6, () => `open ${user()} ${name()}`], [1, () => r.chance(0.4) ? `allow ${user()}` : null], [2, () => 'loaded'], [2, () => `unload ${name()}`]])];
});
```
=====
# Chain of Responsibility: Who Approves It
easy | Linked List, Object-Oriented Programming
class ApprovalDesk(string[] names, int[] limits)
ask(int amount) string
away(string name) bool
back(string name) bool
path(int amount) string[]

**What it is for.** A request goes along a chain of objects, and each of them either handles it or passes it on. Whoever sends it doesn't know who will answer. The chain can be changed while the program runs.

```mermaid
classDiagram
    class Approver {
        -Approver next
        -int limit
        +handle(amount) String
    }
    Approver --> Approver : next
```

**When to use it.** For approvals, for the middleware of a web server (who is it, may they do it, is it too often, and then the page), and for events of a page that go up from a button to the window. **When not to:** if it is always clear who handles what. And think about the end: what happens if nobody does?

### Your task

Somebody in a company wants to spend money. The chain has `names[i]`, who can approve up to `limits[i]`. The limits don't have to grow along it.

- `ask(amount)`: return the first one in the chain who is there and can approve this amount, or `nobody`.
- `away(name)`: this person is away, and everything is passed on. Return `false` if that was so already, or if there is no such person.
- `back(name)`: the person is there again. Return `false` if they weren't away.
- `path(amount)`: all who saw the request, from the first one up to the one who approved it. Those who are away don't see it. If nobody approves it, it is all who are there.

## Sample
[["tina", "mike", "boss"], [100, 1000, 50000]]
ask 80
ask 1000
path 1000
away mike
away mike
ask 500
path 500
ask 90000
back mike
back anna
ask 500

## Checklist
- Each link only knows itself and the next one
- The chain isn't a loop outside that looks into the links
- What happens at the end of the chain is decided in one place

## Design
Each approver has `handle`, which answers or calls `next.handle`. Somebody who is away is still in the chain, and only passes on. To add a link, you change one `next`.

In many programs, the chain is a list with a loop, or functions that call `next()`, as in Express. The idea is the same. What counts is that the links don't know each other's rules.

## Python
```python
class Approver:
    def __init__(self, name, limit, following):
        self.name, self.limit, self.following = name, limit, following
        self.is_away = False

    def handle(self, amount, seen):
        if not self.is_away:
            seen.append(self.name)
            if amount <= self.limit:
                return self.name
        return self.following.handle(amount, seen) if self.following else "nobody"


class ApprovalDesk:
    def __init__(self, names, limits):
        self.people, self.first = {}, None
        for name, limit in reversed(list(zip(names, limits))):
            self.first = self.people[name] = Approver(name, limit, self.first)

    def ask(self, amount):
        return self.first.handle(amount, [])

    def set(self, name, is_away):
        person = self.people.get(name)
        if not person or person.is_away == is_away:
            return False
        person.is_away = is_away
        return True

    def away(self, name):
        return self.set(name, True)

    def back(self, name):
        return self.set(name, False)

    def path(self, amount):
        seen = []
        self.first.handle(amount, seen)
        return seen
```

## Java
```java
class Approver {
    private final String name;
    private final int limit;
    private final Approver next; // none at the end
    private boolean isAway = false;

    Approver(String name, int limit, Approver next) {
        this.name = name;
        this.limit = limit;
        this.next = next;
    }

    /** Writes down who saw it, and returns who approved it. */
    String handle(int amount, List<String> seen) {
        if (!isAway) {
            seen.add(name);
            if (amount <= limit) return name;
        }
        return next == null ? "nobody" : next.handle(amount, seen);
    }

    boolean setAway(boolean now) {
        boolean changes = isAway != now;
        isAway = now;
        return changes;
    }
}

class ApprovalDesk {
    private final Map<String, Approver> people = new HashMap<>();
    private Approver first;

    public ApprovalDesk(String[] names, int[] limits) {
        for (int i = names.length - 1; i >= 0; i--) {
            first = new Approver(names[i], limits[i], first);
            people.put(names[i], first);
        }
    }

    public String ask(int amount) { return first.handle(amount, new ArrayList<>()); }
    public boolean away(String name) { return people.containsKey(name) && people.get(name).setAway(true); }
    public boolean back(String name) { return people.containsKey(name) && people.get(name).setAway(false); }

    public String[] path(int amount) {
        List<String> seen = new ArrayList<>();
        first.handle(amount, seen);
        return seen.toArray(new String[0]);
    }
}
```

## Tests
```js
return [[1, 25], [5, 100], [30, 400]].map(([n, count]) => {
    const name = () => `a${r.int(1, n + (r.chance(0.1) ? 1 : 0))}`;
    return [[r.many(n, i => `a${i + 1}`), r.many(n, i => r.int(1, 1000) + i * 30)], callsOf(r, count, [[4, () => `ask ${r.int(1, 1000 + n * 32)}`], [2, () => `away ${name()}`], [2, () => `back ${name()}`], [2, () => `path ${r.int(1, 1000 + n * 32)}`]])];
});
```
=====
# Command: Buttons of a Smart Home
medium | Stack, Object-Oriented Programming
class SmartHome()
set(string lamp, int level) int
record(string macro) bool
save() int
play(string macro) bool
undo() bool
level(string lamp) int

**What it is for.** An action becomes an object. It can then be stored, put into a queue, sent to another computer, done again, or taken back. Whoever calls `execute()` doesn't have to know what happens.

```mermaid
classDiagram
    class Command {
        <<interface>>
        +execute()
        +undo()
    }
    class SetLevel {
        -lamp
        -level
        -before
    }
    class Macro {
        -List~Command~ commands
    }
    class History
    Command <|.. SetLevel
    Command <|.. Macro
    Macro "1" o-- "*" Command
    History "1" o-- "*" Command
```

**When to use it.** For undo, for jobs that are done later, for menus and shortcuts that do the same thing, and for macros. **When not to:** if nothing has to be stored. A function is an action, too, and in many languages it can be stored as well.

### Your task

Write the control of lamps. Each lamp has a level, which is 0 at first.

- `set(lamp, level)`: return the level that the lamp had before.
- `record(macro)`: from now on, every `set` is also written into a macro. Return `false`, and change nothing, if one is being recorded already.
- `save()`: ends the recording. Return how many commands are in the macro, or `-1` if none was being recorded. If there is a macro with this name, it is replaced now. Before that, it can still be played.
- `play(macro)`: does all commands of a macro. Return `false` if there is no such macro, or if one is being recorded.
- `undo()`: takes the last thing back: one `set`, or all changes of one `play`. Return whether there was something. It doesn't change a recording.
- `level(lamp)`: the level of a lamp.

## Sample
[]
set desk 30
record evening
set desk 80
set sofa 40
play evening
save
undo
level desk
play evening
level desk
undo
level sofa
undo
undo
play morning

## Checklist
- A macro is a command, and undoing it needs no special case
- A command remembers itself what it needs to be taken back
- The commands of a macro are made new for each `play`, because they remember something

## Design
`Macro` is a command that contains commands: a Composite. Its `undo` goes through them backwards, which matters if the same lamp is in it twice.

A command stores the level from before when it is executed. So the same object must not be executed twice while both are still in the history. That is why a macro keeps what should happen, and makes new commands each time.

## Python
```python
class SetLevel:
    def __init__(self, levels, lamp, level):
        self.levels, self.lamp, self.level, self.before = levels, lamp, level, 0

    def execute(self):
        self.before = self.levels.get(self.lamp, 0)
        self.levels[self.lamp] = self.level

    def undo(self):
        self.levels[self.lamp] = self.before


class Macro:
    def __init__(self, commands):
        self.commands = commands

    def execute(self):
        for command in self.commands:
            command.execute()

    def undo(self):
        for command in reversed(self.commands):
            command.undo()


class SmartHome:
    def __init__(self):
        self.levels, self.macros, self.history = {}, {}, []
        self.recording, self.steps = None, []

    def do(self, command):
        command.execute()
        self.history.append(command)

    def set(self, lamp, level):
        before = self.level(lamp)
        self.do(SetLevel(self.levels, lamp, level))
        if self.recording:
            self.steps.append((lamp, level))
        return before

    def record(self, macro):
        if self.recording:
            return False
        self.recording, self.steps = macro, []
        return True

    def save(self):
        if not self.recording:
            return -1
        self.macros[self.recording] = self.steps
        self.recording = None
        return len(self.steps)

    def play(self, macro):
        if self.recording or macro not in self.macros:
            return False
        self.do(Macro([SetLevel(self.levels, lamp, level) for lamp, level in self.macros[macro]]))
        return True

    def undo(self):
        if not self.history:
            return False
        self.history.pop().undo()
        return True

    def level(self, lamp):
        return self.levels.get(lamp, 0)
```

## Java
```java
interface Command {
    void execute();
    void undo();
}

class Lamp {
    int level = 0;
}

class SetLevel implements Command {
    private final Lamp lamp;
    private final int level;
    private int before;

    SetLevel(Lamp lamp, int level) {
        this.lamp = lamp;
        this.level = level;
    }

    public void execute() {
        before = lamp.level;
        lamp.level = level;
    }

    public void undo() { lamp.level = before; }
    int before() { return before; }
    /** The same again, with its own memory. */
    SetLevel again() { return new SetLevel(lamp, level); }
}

class Macro implements Command {
    private final List<SetLevel> commands;

    Macro(List<SetLevel> commands) { this.commands = commands; }

    public void execute() { commands.forEach(Command::execute); }

    public void undo() {
        for (int i = commands.size() - 1; i >= 0; i--) commands.get(i).undo();
    }
}

class SmartHome {
    private final Map<String, Lamp> lamps = new HashMap<>();
    private final Map<String, List<SetLevel>> macros = new HashMap<>();
    private final Deque<Command> history = new ArrayDeque<>();
    private String recording; // the name of the macro
    private List<SetLevel> steps;

    public SmartHome() {}

    private Lamp lamp(String name) { return lamps.computeIfAbsent(name, key -> new Lamp()); }

    private void run(Command command) {
        command.execute();
        history.push(command);
    }

    public int set(String name, int level) {
        SetLevel command = new SetLevel(lamp(name), level);
        run(command);
        if (recording != null) steps.add(command.again());
        return command.before();
    }

    public boolean record(String macro) {
        if (recording != null) return false;
        recording = macro;
        steps = new ArrayList<>();
        return true;
    }

    public int save() {
        if (recording == null) return -1;
        macros.put(recording, steps);
        recording = null;
        return steps.size();
    }

    public boolean play(String macro) {
        if (recording != null || !macros.containsKey(macro)) return false;
        run(new Macro(macros.get(macro).stream().map(SetLevel::again).toList()));
        return true;
    }

    public boolean undo() {
        if (history.isEmpty()) return false;
        history.pop().undo();
        return true;
    }

    public int level(String name) { return lamp(name).level; }
}
```

## Tests
```js
return [30, 150, 600].map(count => {
    const lamp = () => `l${r.int(1, 5)}`, macro = () => `m${r.int(1, 3)}`;
    return [[], callsOf(r, count, [[7, () => `set ${lamp()} ${r.int(0, 100)}`], [1, () => `record ${macro()}`], [2, () => 'save'], [2, () => `play ${macro()}`], [3, () => 'undo'], [3, () => `level ${lamp()}`]])];
});
```
=====
# Interpreter: A Small Calculator Language
medium | Stack, Recursion
class FormulaReader()
set(string name, int value) void
evaluate(string formula) int
simplify(string formula) string

**What it is for.** There is a small language, such as formulas or search conditions, and its sentences should be understood again and again. Each rule of the language becomes a class, and a sentence becomes a tree of objects. Each of them can evaluate itself.

```mermaid
classDiagram
    class Expression {
        <<interface>>
        +value(variables) int
    }
    class Number
    class Variable
    class Operation {
        -sign
        -Expression left
        -Expression right
    }
    Expression <|.. Number
    Expression <|.. Variable
    Expression <|.. Operation
    Operation o-- Expression
```

**When to use it.** For small languages: rules of a shop, filters, formulas in a table. **When not to:** for anything larger. Use a parser library then, or a language that exists.

### Your task

Formulas are made of whole numbers, names of small letters, `+`, `-`, `*` and parentheses, without spaces. `*` goes before `+` and `-`, and otherwise it goes from left to right.

- `set(name, value)`: gives a variable a value. Those without one are 0.
- `evaluate(formula)`: the value of a formula.
- `simplify(formula)`: the formula with as few parentheses as possible. One pair is only needed around a `+` or `-` that is part of a `*`, and around a `+` or `-` to the right of a `-`. Nothing else changes: nothing is calculated or sorted. Also around a `+`, `-` or `*` to the right of the same kind, such as in `a+(b+c)`, they are kept only if one of these two rules asks for it.

All formulas are right, and no value or step is above a billion.

## Sample
[]
set a 4
evaluate (a+2)*3
evaluate a-(2-b)-1
simplify ((a+2))*(3)
simplify a+(b+c)
simplify a-(b*c)-(d+1)
simplify (a*b)*(c-d)

## Checklist
- Reading the text and calculating are two separate steps
- Each kind of expression calculates itself, without a large `switch` outside
- Which sign goes first is in one place

## Design
The text becomes a tree once, and then each node answers questions: what is your value, and how are you written. Another question, such as "which variables are in you", is one more method, or a Visitor if there are many.

The tree is made by **recursive descent**, with one method for each level: a sum is made of products, and a product is made of numbers, variables and parentheses. That is how `*` goes first, without any comparison of priorities.

The pattern itself is only about the tree. It doesn't say how the text is read.

## Python
```python
import re


class Number:
    level = 3

    def __init__(self, text):
        self.text = text

    def value(self, variables):
        return int(self.text) if self.text.isdigit() else variables.get(self.text, 0)

    def __str__(self):
        return self.text


class Operation:
    def __init__(self, sign, left, right):
        self.sign, self.left, self.right = sign, left, right
        self.level = 2 if sign == "*" else 1

    def value(self, variables):
        a, b = self.left.value(variables), self.right.value(variables)
        return a * b if self.sign == "*" else a + b if self.sign == "+" else a - b

    def __str__(self):
        left = f"({self.left})" if self.left.level < self.level else str(self.left)
        needs = self.right.level < self.level or (self.sign == "-" and self.right.level == 1)
        return left + self.sign + (f"({self.right})" if needs else str(self.right))


class FormulaReader:
    def __init__(self):
        self.variables = {}

    def parse(self, formula):
        self.tokens = re.findall(r"\d+|[a-z]+|.", formula)[::-1]
        return self.chain("+-", lambda: self.chain("*", self.single))

    def chain(self, signs, part):
        found = part()
        while self.tokens and self.tokens[-1] in signs:
            found = Operation(self.tokens.pop(), found, part())
        return found

    def single(self):
        token = self.tokens.pop()
        if token != "(":
            return Number(token)
        inner = self.chain("+-", lambda: self.chain("*", self.single))
        self.tokens.pop()
        return inner

    def set(self, name, value):
        self.variables[name] = value

    def evaluate(self, formula):
        return self.parse(formula).value(self.variables)

    def simplify(self, formula):
        return str(self.parse(formula))
```

## Java
```java
interface Expression {
    int value(Map<String, Integer> variables);
    /** How strongly its parts belong together. */
    default int level() { return 3; }
}

record NumberExpression(int number) implements Expression {
    public int value(Map<String, Integer> variables) { return number; }
    @Override public String toString() { return String.valueOf(number); }
}

record Variable(String name) implements Expression {
    public int value(Map<String, Integer> variables) { return variables.getOrDefault(name, 0); }
    @Override public String toString() { return name; }
}

record Operation(char sign, Expression left, Expression right) implements Expression {
    public int value(Map<String, Integer> variables) {
        int a = left.value(variables), b = right.value(variables);
        return sign == '*' ? a * b : sign == '+' ? a + b : a - b;
    }

    public int level() { return sign == '*' ? 2 : 1; }

    @Override
    public String toString() {
        return wrap(left, left.level() < level()) + sign + wrap(right, right.level() < level() || (sign == '-' && right.level() == level()));
    }

    private static String wrap(Expression part, boolean isNeeded) { return isNeeded ? "(" + part + ")" : part.toString(); }
}

/** Makes the tree. Each level of the language is a method. */
class Parser {
    private final String text;
    private int at = 0;

    Parser(String text) { this.text = text; }

    private boolean isAt(String signs) { return at < text.length() && signs.indexOf(text.charAt(at)) >= 0; }

    Expression sum() {
        Expression found = product();
        while (isAt("+-")) found = new Operation(text.charAt(at++), found, product());
        return found;
    }

    private Expression product() {
        Expression found = single();
        while (isAt("*")) found = new Operation(text.charAt(at++), found, single());
        return found;
    }

    private Expression single() {
        if (isAt("(")) {
            at++;
            Expression inner = sum();
            at++;
            return inner;
        }
        int start = at;
        while (at < text.length() && Character.isLetterOrDigit(text.charAt(at))) at++;
        String word = text.substring(start, at);
        return Character.isDigit(word.charAt(0)) ? new NumberExpression(Integer.parseInt(word)) : new Variable(word);
    }
}

class FormulaReader {
    private final Map<String, Integer> variables = new HashMap<>();

    public FormulaReader() {}

    public void set(String name, int value) { variables.put(name, value); }
    public int evaluate(String formula) { return new Parser(formula).sum().value(variables); }
    public String simplify(String formula) { return new Parser(formula).sum().toString(); }
}
```

## Tests
```js
const single = () => r.chance(0.5) ? r.pick(['a', 'b', 'size', 'x']) : String(r.int(0, 9));
const formula = depth => depth === 0 || r.chance(0.15) ? single() : r.pick([
    () => `${formula(depth - 1)}${r.pick('+-*')}${formula(depth - 1)}`, () => `(${formula(depth - 1)})${r.pick('+-*')}${formula(depth - 1)}`,
    () => `${formula(depth - 1)}${r.pick('+-*')}(${formula(depth - 1)})`, () => `(${formula(depth - 1)})`
])();
// At most 8 values of at most 9 are multiplied
return [20, 80, 250].map(count => [[], callsOf(r, count, [[2, () => `set ${r.pick(['a', 'b', 'size', 'x'])} ${r.int(0, 9)}`], [4, () => `evaluate ${formula(3)}`], [4, () => `simplify ${formula(r.int(1, 4))}`]])]);
```
