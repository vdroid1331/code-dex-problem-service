# Singleton: One Object for All Settings
easy | Object-Oriented Programming
class SettingsDesk()
set(string part, string key, string value) void
get(string part, string key) string
made() int

**What it is for.** There should be exactly one object of a class, and everybody can get it. The class makes it itself, on the first use, and doesn't let anybody else make another one.

```mermaid
classDiagram
    class Settings {
        -Settings instance$
        -Settings()
        +getInstance()$ Settings
        +get(key) String
    }
    class Login
    class Cart
    Login ..> Settings
    Cart ..> Settings
```

**When to use it.** For things of which a program really has only one: its settings, a pool of connections, a registry of loggers. **When not to:** if it is only handy to reach something from everywhere. A singleton is a global variable. Tests influence each other through it, and nobody sees from outside what a class depends on. Passing one object to all who need it is usually better.

### Your task

The parts of a program, such as `login` and `cart`, share their settings.

- `set(part, key, value)`: a part changes a setting.
- `get(part, key)`: a part reads a setting. Return `none` if nobody has set it.
- `made()`: how many settings objects there have been so far. It is `0` until a part uses one for the first time, and never more than `1`.

## Sample
[]
made
set login theme dark
get cart theme
get cart size
made

## Checklist
- The object is made when it is needed for the first time, and not before
- Nobody outside the class can make a second one
- It is clear what happens if two threads ask for it first at the same moment

## Design
The parts never make settings. They ask the class for its one object, which is made then.

In Java, a nested class is the usual way: Java loads `Holder` only when it is used, and makes sure that only one thread does it. An `enum` with one value works as well. In Python and JavaScript, a module is a singleton already, because it is only loaded once.

Our solution has one settings object for each `SettingsDesk` and not for the whole program, so that one test can't disturb the next one. That is exactly the trouble with singletons.

## Python
```python
class Settings:
    def __init__(self):
        self.values = {}


class SettingsDesk:
    def __init__(self):
        self.instance, self.count = None, 0

    def settings(self):
        """The only place where settings are made."""
        if self.instance is None:
            self.instance = Settings()
            self.count += 1
        return self.instance

    def set(self, part, key, value):
        self.settings().values[key] = value

    def get(self, part, key):
        return self.settings().values.get(key, "none")

    def made(self):
        return self.count
```

## Java
```java
class Settings {
    private static Settings instance;
    private static int made = 0;
    private final Map<String, String> values = new HashMap<>();

    private Settings() { made++; }

    static synchronized Settings getInstance() {
        if (instance == null) instance = new Settings();
        return instance;
    }

    static int made() { return made; }
    /** Only for tests: a new desk starts from the beginning. */
    static void forget() {
        instance = null;
        made = 0;
    }

    void set(String key, String value) { values.put(key, value); }
    String get(String key) { return values.getOrDefault(key, "none"); }
}

class SettingsDesk {
    public SettingsDesk() { Settings.forget(); }

    public void set(String part, String key, String value) { Settings.getInstance().set(key, value); }
    public String get(String part, String key) { return Settings.getInstance().get(key); }
    public int made() { return Settings.made(); }
}
```

## Tests
```js
return [20, 100, 400].map((count, i) => [[], [...r.many(i, () => 'made'), ...callsOf(r, count, [[3, () => `set p${r.int(1, 5)} k${r.int(1, 9)} v${r.int(1, 99)}`], [4, () => `get p${r.int(1, 5)} k${r.int(1, 10)}`], [1, () => 'made']])]]);
```
=====
# Factory Method: Ways to Send a Parcel
easy | Object-Oriented Programming
class ParcelOffice()
send(string way, int weight) string
price(string way, int weight) int
sent(string way) int

**What it is for.** A class needs an object, but its subclasses should decide which one. So the class calls a method that makes it, the factory method, and each subclass has its own.

```mermaid
classDiagram
    class Sender {
        <<abstract>>
        +send(weight) String
        #makeVehicle()* Vehicle
    }
    class Vehicle {
        <<interface>>
        +limit() int
        +price(weight) int
    }
    Sender <|-- RoadSender
    Sender <|-- SeaSender
    Sender <|-- AirSender
    Sender ..> Vehicle
    Vehicle <|.. Truck
    Vehicle <|.. Ship
    Vehicle <|.. Drone
    RoadSender ..> Truck : makes
    SeaSender ..> Ship : makes
    AirSender ..> Drone : makes
```

**When to use it.** If the steps are the same and only the object differs, and if others should be able to add their own kinds without changing your code. **When not to:** if one function with a small table of kinds is enough. In languages with functions as values, a dictionary from a name to a constructor does the same with less.

### Your task

An office sends parcels in three ways. Every parcel gets its own new vehicle.

| Way | Vehicle | Takes up to | Price |
|---|---|---|---|
| `road` | `truck` | 1000 | 5 + 2 for each kilogram |
| `sea` | `ship` | 100000 | 50 + 1 for each kilogram |
| `air` | `drone` | 5 | 20 + 10 for each kilogram |

- `send(way, weight)`: return the vehicle with its number, such as `truck-1` for the first truck. Return `too-heavy` if the vehicle can't take the parcel, and `unknown` for another way. Both use no number.
- `price(way, weight)`: what it costs, or `-1` if it can't be sent like this.
- `sent(way)`: how many parcels were sent in this way.

## Sample
[]
send road 20
send air 2
send air 6
send air 5
send foot 1
price sea 300
price air 6
sent air
sent foot

## Checklist
- What all ways have in common is written once
- Another way to send needs new classes, and one line where they are listed
- Nobody but the factory method knows the concrete classes

## Design
`Sender.send` has the steps that are always the same: make a vehicle, ask whether it can take the parcel, and give it a number. Only `makeVehicle` is different. In Java, a constructor reference such as `Truck::new` is the shortest factory method.

Don't mix this up with a **simple factory**, which is one method with a `switch` that makes objects. That is no pattern of the book, and often all that you need.

## Python
```python
class Vehicle:
    def __init__(self, name, limit, base, per_kg):
        self.name, self.limit, self.base, self.per_kg = name, limit, base, per_kg


class Sender:
    def __init__(self):
        self.count = 0

    def make_vehicle(self):
        raise NotImplementedError

    def price(self, weight):
        vehicle = self.make_vehicle()
        return vehicle.base + vehicle.per_kg * weight if weight <= vehicle.limit else -1

    def send(self, weight):
        vehicle = self.make_vehicle()
        if weight > vehicle.limit:
            return "too-heavy"
        self.count += 1
        return f"{vehicle.name}-{self.count}"


class RoadSender(Sender):
    def make_vehicle(self):
        return Vehicle("truck", 1000, 5, 2)


class SeaSender(Sender):
    def make_vehicle(self):
        return Vehicle("ship", 100000, 50, 1)


class AirSender(Sender):
    def make_vehicle(self):
        return Vehicle("drone", 5, 20, 10)


class ParcelOffice:
    def __init__(self):
        self.senders = {"road": RoadSender(), "sea": SeaSender(), "air": AirSender()}

    def send(self, way, weight):
        return self.senders[way].send(weight) if way in self.senders else "unknown"

    def price(self, way, weight):
        return self.senders[way].price(weight) if way in self.senders else -1

    def sent(self, way):
        return self.senders[way].count if way in self.senders else 0
```

## Java
```java
interface Vehicle {
    String name();
    int limit();
    int price(int weight);
}

class Truck implements Vehicle {
    public String name() { return "truck"; }
    public int limit() { return 1000; }
    public int price(int weight) { return 5 + 2 * weight; }
}

class Ship implements Vehicle {
    public String name() { return "ship"; }
    public int limit() { return 100000; }
    public int price(int weight) { return 50 + weight; }
}

class Drone implements Vehicle {
    public String name() { return "drone"; }
    public int limit() { return 5; }
    public int price(int weight) { return 20 + 10 * weight; }
}

abstract class Sender {
    private int count = 0;

    /** The factory method. */
    protected abstract Vehicle makeVehicle();

    String send(int weight) {
        Vehicle vehicle = makeVehicle();
        return weight > vehicle.limit() ? "too-heavy" : vehicle.name() + "-" + ++count;
    }

    int price(int weight) {
        Vehicle vehicle = makeVehicle();
        return weight > vehicle.limit() ? -1 : vehicle.price(weight);
    }

    int count() { return count; }
}

class RoadSender extends Sender {
    protected Vehicle makeVehicle() { return new Truck(); }
}

class SeaSender extends Sender {
    protected Vehicle makeVehicle() { return new Ship(); }
}

class AirSender extends Sender {
    protected Vehicle makeVehicle() { return new Drone(); }
}

class ParcelOffice {
    private final Map<String, Sender> senders = Map.of("road", new RoadSender(), "sea", new SeaSender(), "air", new AirSender());

    public ParcelOffice() {}

    public String send(String way, int weight) { return senders.containsKey(way) ? senders.get(way).send(weight) : "unknown"; }
    public int price(String way, int weight) { return senders.containsKey(way) ? senders.get(way).price(weight) : -1; }
    public int sent(String way) { return senders.containsKey(way) ? senders.get(way).count() : 0; }
}
```

## Tests
```js
const way = () => r.pick(['road', 'sea', 'air', 'air', r.chance(0.3) ? 'foot' : 'road']), weight = () => r.pick([r.int(1, 7), r.int(900, 1100), r.int(99900, 100100)]);
return [20, 100, 400].map(count => [[], callsOf(r, count, [[5, () => `send ${way()} ${weight()}`], [3, () => `price ${way()} ${weight()}`], [1, () => `sent ${way()}`]])]);
```
=====
# Abstract Factory: Furniture of One Style
easy | Object-Oriented Programming
class FurnitureShop(string style)
make(string thing) string
room() string[]
style(string style) bool
fits(string first, string second) bool

**What it is for.** There are families of objects that belong together, and a program should use only one family at a time. An abstract factory has a method for each kind of object, and for each family, there is one factory.

```mermaid
classDiagram
    class FurnitureFactory {
        <<interface>>
        +chair() Chair
        +table() Table
        +lamp() Lamp
    }
    class ModernFactory
    class RusticFactory
    class RoyalFactory
    class Shop
    Shop --> FurnitureFactory
    FurnitureFactory <|.. ModernFactory
    FurnitureFactory <|.. RusticFactory
    FurnitureFactory <|.. RoyalFactory
```

**When to use it.** For buttons, menus and windows of different systems, or for a database and a fake one in tests: whoever uses the factory can't mix them by mistake. **When not to:** if there is only one family. Another kind of object then needs a change in every factory, which is the price of this pattern.

### Your task

A shop makes furniture in one style at a time.

| Style | `chair` | `table` | `lamp` |
|---|---|---|---|
| `modern` | `steel-chair` | `glass-table` | `led-lamp` |
| `rustic` | `oak-chair` | `pine-table` | `oil-lamp` |
| `royal` | `velvet-chair` | `marble-table` | `crystal-lamp` |

- `make(thing)`: a `chair`, a `table` or a `lamp` in the current style. Return its name from this list.
- `room()`: a chair, a table and a lamp, in this order.
- `style(style)`: from now on, the shop makes another style. Return whether that is a change. An unknown style changes nothing.
- `fits(first, second)`: whether two things with these names are from the same style. It is `false` if one of them isn't in the list.

## Sample
["modern"]
make table
style rustic
style rustic
style cheap
room
fits oak-chair oil-lamp
fits oak-chair led-lamp
fits oak-chair oak-table

## Checklist
- The shop never asks for the style when it makes something
- All things of a style are in one class
- It isn't possible to get things from two styles by mistake

## Design
The shop keeps one factory, and changing the style means changing this object. There is no `if (style == "modern")` in `make` or `room`.

**Factory Method or Abstract Factory?** A factory method makes one thing, and subclasses decide which. An abstract factory makes a whole family, and is an object that you pass around. Its methods are often factory methods.

## Python
```python
class Factory:
    def __init__(self, chair, table, lamp):
        self.things = {"chair": chair, "table": table, "lamp": lamp}


FACTORIES = {
    "modern": Factory("steel-chair", "glass-table", "led-lamp"),
    "rustic": Factory("oak-chair", "pine-table", "oil-lamp"),
    "royal": Factory("velvet-chair", "marble-table", "crystal-lamp"),
}


class FurnitureShop:
    def __init__(self, style):
        self.factory = FACTORIES[style]

    def make(self, thing):
        return self.factory.things[thing]

    def room(self):
        return [self.make("chair"), self.make("table"), self.make("lamp")]

    def style(self, style):
        factory = FACTORIES.get(style, self.factory)
        changes = factory is not self.factory
        self.factory = factory
        return changes

    def fits(self, first, second):
        return any({first, second} <= set(factory.things.values()) for factory in FACTORIES.values())
```

## Java
```java
interface FurnitureFactory {
    String chair();
    String table();
    String lamp();

    default List<String> all() { return List.of(chair(), table(), lamp()); }
}

class ModernFactory implements FurnitureFactory {
    public String chair() { return "steel-chair"; }
    public String table() { return "glass-table"; }
    public String lamp() { return "led-lamp"; }
}

class RusticFactory implements FurnitureFactory {
    public String chair() { return "oak-chair"; }
    public String table() { return "pine-table"; }
    public String lamp() { return "oil-lamp"; }
}

class RoyalFactory implements FurnitureFactory {
    public String chair() { return "velvet-chair"; }
    public String table() { return "marble-table"; }
    public String lamp() { return "crystal-lamp"; }
}

class FurnitureShop {
    private static final Map<String, FurnitureFactory> STYLES = Map.of("modern", new ModernFactory(), "rustic", new RusticFactory(), "royal", new RoyalFactory());
    private FurnitureFactory factory;

    public FurnitureShop(String style) { factory = STYLES.get(style); }

    public String make(String thing) {
        return switch (thing) {
            case "chair" -> factory.chair();
            case "table" -> factory.table();
            default -> factory.lamp();
        };
    }

    public String[] room() { return factory.all().toArray(new String[0]); }

    public boolean style(String style) {
        FurnitureFactory before = factory;
        factory = STYLES.getOrDefault(style, factory);
        return factory != before;
    }

    public boolean fits(String first, String second) { return STYLES.values().stream().anyMatch(one -> one.all().containsAll(List.of(first, second))); }
}
```

## Tests
```js
const names = ['steel-chair', 'glass-table', 'led-lamp', 'oak-chair', 'pine-table', 'oil-lamp', 'velvet-chair', 'marble-table', 'crystal-lamp', 'oak-table'];
return ['modern', 'rustic', 'royal'].map((style, i) => [[style], callsOf(r, [20, 60, 200][i], [[3, () => `make ${r.pick(['chair', 'table', 'lamp'])}`], [1, () => 'room'], [2, () => `style ${r.pick(['modern', 'rustic', 'royal', 'cheap'])}`], [3, () => `fits ${r.pick(names)} ${r.pick(names)}`]])]);
```
=====
# Builder: A Query Step by Step
easy | String, Object-Oriented Programming
class QueryMaker()
table(string name) void
column(string name) void
where(string condition) void
limit(int count) void
build() string
clear() void

**What it is for.** An object has many parts, most of which are optional. Instead of a constructor with ten parameters, a builder takes them one after the other, in any order, and makes the object at the end.

```mermaid
classDiagram
    class QueryBuilder {
        +table(name) QueryBuilder
        +column(name) QueryBuilder
        +where(condition) QueryBuilder
        +limit(count) QueryBuilder
        +build() Query
    }
    class Query {
        +text
    }
    QueryBuilder ..> Query : makes
```

**When to use it.** If the finished object shouldn't change any more, and if it has to be checked as a whole. Each step usually returns the builder, so that calls can be written one after the other: `new QueryBuilder().table("users").limit(5).build()`. **When not to:** in languages with named and optional arguments, such as Python, a constructor is often enough.

### Your task

Write a builder for database queries.

- `table(name)` and `limit(count)`: if they are called again, the last one counts.
- `column(name)`: one more column. One that is there already isn't added again.
- `where(condition)`: one more condition, and all of them have to be true.
- `build()`: return the query, with `_` instead of spaces: `SELECT_name,age_FROM_users_WHERE_age>18_AND_city=Pune_LIMIT_5`. Without columns, it is `SELECT_*`, and without conditions or a limit, these parts are missing. Return `error` if there is no table. The builder keeps everything, and more can be added after that.
- `clear()`: begins again from nothing.

## Sample
[]
column name
build
table users
build
where age>18
limit 5
column age
where city=Pune
column name
build
clear
build

## Checklist
- The steps can be called in any order
- What is missing is found in `build`, in one place
- A query that was built doesn't change when the builder goes on

## Design
The builder collects the parts, and `build` puts them together in the right order. The query itself has no methods to change it.

The book also has a **director**: a class that knows which steps make a certain object, such as "all users of a city", and works with any builder. Most programs do without it.

## Python
```python
class QueryMaker:
    def __init__(self):
        self.clear()

    def clear(self):
        self.name, self.columns, self.conditions, self.count = None, [], [], None

    def table(self, name):
        self.name = name

    def column(self, name):
        if name not in self.columns:
            self.columns.append(name)

    def where(self, condition):
        self.conditions.append(condition)

    def limit(self, count):
        self.count = count

    def build(self):
        if self.name is None:
            return "error"
        parts = ["SELECT", ",".join(self.columns) or "*", "FROM", self.name]
        if self.conditions:
            parts += ["WHERE", "_AND_".join(self.conditions)]
        if self.count is not None:
            parts += ["LIMIT", str(self.count)]
        return "_".join(parts)
```

## Java
```java
/** Finished. Nobody can change it. */
record Query(String text) {}

class QueryBuilder {
    private String table;
    private final Set<String> columns = new LinkedHashSet<>();
    private final List<String> conditions = new ArrayList<>();
    private Integer limit;

    QueryBuilder table(String name) {
        table = name;
        return this;
    }

    QueryBuilder column(String name) {
        columns.add(name);
        return this;
    }

    QueryBuilder where(String condition) {
        conditions.add(condition);
        return this;
    }

    QueryBuilder limit(int count) {
        limit = count;
        return this;
    }

    Optional<Query> build() {
        if (table == null) return Optional.empty();
        StringBuilder text = new StringBuilder("SELECT_").append(columns.isEmpty() ? "*" : String.join(",", columns)).append("_FROM_").append(table);
        if (!conditions.isEmpty()) text.append("_WHERE_").append(String.join("_AND_", conditions));
        if (limit != null) text.append("_LIMIT_").append(limit);
        return Optional.of(new Query(text.toString()));
    }
}

class QueryMaker {
    private QueryBuilder builder = new QueryBuilder();

    public QueryMaker() {}

    public void table(String name) { builder.table(name); }
    public void column(String name) { builder.column(name); }
    public void where(String condition) { builder.where(condition); }
    public void limit(int count) { builder.limit(count); }
    public String build() { return builder.build().map(Query::text).orElse("error"); }
    public void clear() { builder = new QueryBuilder(); }
}
```

## Tests
```js
return [20, 80, 300].map(count => [[], callsOf(r, count, [[2, () => `table t${r.int(1, 5)}`], [3, () => `column c${r.int(1, 6)}`], [2, () => `where c${r.int(1, 6)}>${r.int(0, 99)}`], [1, () => `limit ${r.int(0, 50)}`], [4, () => 'build'], [1, () => 'clear']])]);
```
=====
# Prototype: Copies of a Drawing
easy | Object-Oriented Programming
class DrawingCopies()
shape(string name, string kind, int size, string color) bool
copy(string original, string to) bool
paint(string name, string color) bool
label(string name, string text) bool
show(string name) string

**What it is for.** New objects are made by copying an existing one. Whoever copies doesn't have to know its class, and not all of its parts. Each object copies itself.

```mermaid
classDiagram
    class Shape {
        <<interface>>
        +copy() Shape
    }
    class Circle {
        -color
        -labels
        +copy() Shape
    }
    class Square {
        +copy() Shape
    }
    class Board
    Shape <|.. Circle
    Shape <|.. Square
    Board "1" o-- "*" Shape
```

**When to use it.** If making an object from nothing is slow or complicated, and most new ones are almost the same as one that is there, such as enemies in a game or templates for letters. **The trap:** a copy has to be deep enough. If the copy shares a list with the original, a change of one is also a change of the other.

### Your task

Write the shapes of a drawing program.

- `shape(name, kind, size, color)`: a new shape of the kind `circle` or `square`. Return `false` if the name is taken.
- `copy(original, to)`: a copy of a shape under a new name, with its labels. Return `false` if there is no such shape, or if the new name is taken.
- `paint(name, color)`: only this shape gets a new color. Return whether it exists.
- `label(name, text)`: only this shape gets one more label. Return whether it exists.
- `show(name)`: such as `circle:5:red:big,new`, with the labels in their order, or `circle:5:red:-` without labels. It is `none` for an unknown shape.

## Sample
[]
shape a circle 5 red
label a big
copy a b
label b new
paint b blue
show a
show b
copy c d
copy a b
show d

## Checklist
- A shape copies itself, and the board doesn't read all of its parts
- The list of labels is copied, too, and not shared
- Another part of a shape can't be forgotten in some other class

## Design
Each class has its own `copy`, which calls a constructor with its own values. The labels are copied into a new list: that makes it a **deep copy**. The color is a text that can't change, so both can share it.

Many languages have something for this: `copy.deepcopy` in Python, `structuredClone` in JavaScript. In Java, avoid `clone()`, which makes a shallow copy and has strange rules. A constructor that takes another object is clearer.

## Python
```python
class Shape:
    def __init__(self, kind, size, color, labels=()):
        self.kind, self.size, self.color, self.labels = kind, size, color, list(labels)

    def copy(self):
        return Shape(self.kind, self.size, self.color, self.labels)


class DrawingCopies:
    def __init__(self):
        self.shapes = {}

    def shape(self, name, kind, size, color):
        if name in self.shapes:
            return False
        self.shapes[name] = Shape(kind, size, color)
        return True

    def copy(self, source, to):
        if source not in self.shapes or to in self.shapes:
            return False
        self.shapes[to] = self.shapes[source].copy()
        return True

    def paint(self, name, color):
        if name not in self.shapes:
            return False
        self.shapes[name].color = color
        return True

    def label(self, name, text):
        if name not in self.shapes:
            return False
        self.shapes[name].labels.append(text)
        return True

    def show(self, name):
        shape = self.shapes.get(name)
        return f"{shape.kind}:{shape.size}:{shape.color}:{','.join(shape.labels) or '-'}" if shape else "none"
```

## Java
```java
abstract class Shape {
    final int size;
    String color;
    final List<String> labels = new ArrayList<>();

    Shape(int size, String color) {
        this.size = size;
        this.color = color;
    }

    /** What all copies need. The list is a new one. */
    protected Shape(Shape other) {
        this(other.size, other.color);
        labels.addAll(other.labels);
    }

    abstract Shape copy();
    abstract String kind();

    @Override
    public String toString() { return kind() + ":" + size + ":" + color + ":" + (labels.isEmpty() ? "-" : String.join(",", labels)); }
}

class Circle extends Shape {
    Circle(int size, String color) { super(size, color); }
    private Circle(Circle other) { super(other); }

    Shape copy() { return new Circle(this); }
    String kind() { return "circle"; }
}

class Square extends Shape {
    Square(int size, String color) { super(size, color); }
    private Square(Square other) { super(other); }

    Shape copy() { return new Square(this); }
    String kind() { return "square"; }
}

class DrawingCopies {
    private final Map<String, Shape> shapes = new HashMap<>();

    public DrawingCopies() {}

    public boolean shape(String name, String kind, int size, String color) {
        return shapes.putIfAbsent(name, kind.equals("circle") ? new Circle(size, color) : new Square(size, color)) == null;
    }

    public boolean copy(String from, String to) {
        return shapes.containsKey(from) && shapes.putIfAbsent(to, shapes.get(from).copy()) == null;
    }

    public boolean paint(String name, String color) {
        if (!shapes.containsKey(name)) return false;
        shapes.get(name).color = color;
        return true;
    }

    public boolean label(String name, String text) { return shapes.containsKey(name) && shapes.get(name).labels.add(text); }
    public String show(String name) { return shapes.containsKey(name) ? shapes.get(name).toString() : "none"; }
}
```

## Tests
```js
return [[4, 25], [12, 100], [60, 400]].map(([n, count]) => {
    const name = () => `s${r.int(1, n)}`, color = () => r.pick(['red', 'blue', 'green']);
    return [[], callsOf(r, count, [[2, () => `shape ${name()} ${r.pick(['circle', 'square'])} ${r.int(1, 99)} ${color()}`], [3, () => `copy ${name()} ${name()}`], [2, () => `paint ${name()} ${color()}`], [3, () => `label ${name()} ${r.text(2)}`], [4, () => `show ${name()}`]])];
});
```
=====
# Adapter: Thermometers That Don't Match
easy | Math, Object-Oriented Programming
class WeatherDesk()
add(string name, string kind) bool
measure(string name, int value) bool
celsius(string name) int
warmest() string

**What it is for.** There is a class that does what you need, but with another interface than your code expects. An adapter stands between them: it has the interface that you want, and translates each call.

```mermaid
classDiagram
    class Thermometer {
        <<interface>>
        +celsius() int
    }
    class FahrenheitAdapter {
        -device
        +celsius() int
    }
    class AmericanDevice {
        +readFahrenheit() int
    }
    class WeatherDesk
    WeatherDesk --> Thermometer
    Thermometer <|.. FahrenheitAdapter
    FahrenheitAdapter --> AmericanDevice
```

**When to use it.** For code that you can't or don't want to change: a library, an old system, or the interface of a payment provider. Your own code then only knows your interface, and the provider can be replaced. **When not to:** if both sides are yours. Then change one of them.

### Your task

A weather station has devices from different makers. A `metric` one measures in degrees Celsius, an `american` one in degrees Fahrenheit, and a `lab` one in tenths of a Kelvin.

- `add(name, kind)`: a new device. Return `false` if the name is taken or the kind is unknown.
- `measure(name, value)`: a device measures a new value in its own unit. Return whether it exists.
- `celsius(name)`: the last value of a device in whole degrees Celsius, or `-999` if there is none.
- `warmest()`: the device with the highest value in whole degrees, and of several, the one whose name comes first in the alphabet. It is `none` if nothing was measured.

From Fahrenheit, it is `(f - 32) * 5 / 9`, and from tenths of a Kelvin `(k - 2731) / 10`. Always round down to the next lower whole number, so that -17.2 becomes -18.

## Sample
[]
warmest
add roof metric
add yard american
add cellar lab
add cellar metric
measure roof 21
measure yard 0
celsius yard
measure yard 71
celsius yard
measure cellar 2951
celsius cellar
warmest

## Checklist
- The desk only knows Celsius, and never asks for the kind of a device
- Each formula is in one place, next to the device to which it belongs
- Another maker needs one new adapter, and nothing else

## Design
Each kind of device gets an adapter with `celsius()`. The desk sees only thermometers, and comparing them is easy.

**Rounding** is the small trap: `/` rounds towards zero in Java, C++, Go and JavaScript's `Math.trunc`, so negative values need `Math.floorDiv` or the like. In Python, `//` rounds down already.

**Adapter, Facade, Proxy or Decorator?** All of them wrap something. An adapter changes the interface, a facade makes a new and simpler one for many classes, a proxy has the same one and controls the access, and a decorator has the same one and adds something.

## Python
```python
ADAPTERS = {
    "metric": lambda value: value,
    "american": lambda value: (value - 32) * 5 // 9,
    "lab": lambda value: (value - 2731) // 10,
}


class WeatherDesk:
    def __init__(self):
        self.kinds, self.values = {}, {}

    def add(self, name, kind):
        if name in self.kinds or kind not in ADAPTERS:
            return False
        self.kinds[name] = kind
        return True

    def measure(self, name, value):
        if name not in self.kinds:
            return False
        self.values[name] = ADAPTERS[self.kinds[name]](value)
        return True

    def celsius(self, name):
        return self.values.get(name, -999)

    def warmest(self):
        return min(self.values, key=lambda name: (-self.values[name], name), default="none")
```

## Java
```java
/** What the makers have built. We can't change these. */
class MetricDevice {
    int degrees;
}

class AmericanDevice {
    int fahrenheit;
}

class LabDevice {
    int deciKelvin;
}

/** What the desk wants. */
interface Thermometer {
    void measure(int value);
    int celsius();
}

class MetricAdapter implements Thermometer {
    private final MetricDevice device = new MetricDevice();

    public void measure(int value) { device.degrees = value; }
    public int celsius() { return device.degrees; }
}

class AmericanAdapter implements Thermometer {
    private final AmericanDevice device = new AmericanDevice();

    public void measure(int value) { device.fahrenheit = value; }
    public int celsius() { return Math.floorDiv((device.fahrenheit - 32) * 5, 9); }
}

class LabAdapter implements Thermometer {
    private final LabDevice device = new LabDevice();

    public void measure(int value) { device.deciKelvin = value; }
    public int celsius() { return Math.floorDiv(device.deciKelvin - 2731, 10); }
}

class WeatherDesk {
    private final Map<String, Thermometer> added = new HashMap<>();
    /** Those that have measured something, by name. */
    private final TreeMap<String, Thermometer> used = new TreeMap<>();

    public WeatherDesk() {}

    public boolean add(String name, String kind) {
        Thermometer thermometer = switch (kind) {
            case "metric" -> new MetricAdapter();
            case "american" -> new AmericanAdapter();
            case "lab" -> new LabAdapter();
            default -> null;
        };
        return thermometer != null && added.putIfAbsent(name, thermometer) == null;
    }

    public boolean measure(String name, int value) {
        if (!added.containsKey(name)) return false;
        added.get(name).measure(value);
        used.put(name, added.get(name));
        return true;
    }

    public int celsius(String name) { return used.containsKey(name) ? used.get(name).celsius() : -999; }

    public String warmest() {
        String best = "none";
        for (String name : used.keySet())
            if (best.equals("none") || celsius(name) > celsius(best)) best = name;
        return best;
    }
}
```

## Tests
```js
return [[3, 25], [8, 100], [40, 400]].map(([n, count]) => {
    const name = () => `d${r.int(1, n)}`, kinds = ['metric', 'american', 'lab'];
    return [[], [...r.many(n - 1, i => `add d${i + 1} ${kinds[i % 3]}`), ...callsOf(r, count, [[1, () => `add ${name()} ${r.pick([...kinds, 'magic'])}`], [5, () => { const i = r.int(1, n); return `measure d${i} ${[() => r.int(-30, 45), () => r.int(-20, 110), () => r.int(2431, 3181)][(i - 1) % 3]()}`; }], [3, () => `celsius ${name()}`], [2, () => 'warmest']])]];
});
```
=====
# Bridge: Remotes and Devices
easy | Object-Oriented Programming
class RemoteDesk(string remote, string device)
press(string button) int
connect(string device) void
swap(string remote) void

**What it is for.** Something varies in two directions that have nothing to do with each other, here the remote control and the device. With inheritance alone, you would need a class for each pair: 3 remotes times 4 devices are 12. With a bridge, one side has the other one as a part, and there are only 3 + 4.

```mermaid
classDiagram
    class Remote {
        -Device device
        +press(button)
    }
    class SimpleRemote
    class SmartRemote
    class Device {
        <<interface>>
        +max() int
        +setVolume(value)
    }
    Remote o-- Device : bridge
    Remote <|-- SimpleRemote
    Remote <|-- SmartRemote
    Device <|.. Radio
    Device <|.. Television
```

**When to use it.** If you notice class names with two parts, such as `SmartRadioRemote` and `SmartTelevisionRemote`. Both sides can then get new classes independently. **When not to:** if only one side varies. Then it is just an interface.

### Your task

Every device has a volume, and it is 0 at first. A `radio` goes up to 10, and a `tv` up to 100. Each device remembers its volume when another one is connected.

A `simple` remote has the buttons `up` and `down`, which change the volume by 1. A `smart` one changes it by 5, and also has `mute`: it sets the volume to 0, and pressed again, back to what it was before. Any other change of the volume, also by another remote, ends this, and the next `mute` begins anew. The volume never goes below 0 or above the maximum.

- `press(button)`: return the volume of the device after that, or `-1` if the remote has no such button.
- `connect(device)`: the remote now controls this device. There is one radio and one tv.
- `swap(remote)`: another remote is used, for the same device.

## Sample
["simple", "radio"]
press up
press mute
swap smart
press up
press up
press mute
connect tv
press up
press mute
press mute
connect radio
press mute
press down

## Checklist
- No class knows both a certain remote and a certain device
- The limits belong to the device, and the steps to the remote
- A third device and a third remote would be two classes, and not more

## Design
`Remote` has a `Device`, and only calls its interface. What is muted belongs to the device, because another remote can be used in between.

**Bridge or Strategy?** They look the same in a diagram. A strategy is one exchangeable piece of behavior. A bridge separates two hierarchies that both grow.

## Python
```python
class Device:
    def __init__(self, maximum):
        self.maximum, self.volume, self.before = maximum, 0, None  # before: while it is muted

    def change(self, by):
        self.volume, self.before = max(0, min(self.maximum, self.volume + by)), None

    def mute(self):
        if self.before is None:
            self.volume, self.before = 0, self.volume
        else:
            self.volume, self.before = self.before, None


class SimpleRemote:
    step = 1

    def press(self, device, button):
        if button not in ("up", "down"):
            return False
        device.change(self.step if button == "up" else -self.step)
        return True


class SmartRemote(SimpleRemote):
    step = 5

    def press(self, device, button):
        if button == "mute":
            device.mute()
            return True
        return super().press(device, button)


class RemoteDesk:
    def __init__(self, remote, device):
        self.devices = {"radio": Device(10), "tv": Device(100)}
        self.swap(remote)
        self.connect(device)

    def press(self, button):
        return self.device.volume if self.remote.press(self.device, button) else -1

    def connect(self, device):
        self.device = self.devices[device]

    def swap(self, remote):
        self.remote = SimpleRemote() if remote == "simple" else SmartRemote()
```

## Java
```java
abstract class Device {
    private int volume = 0;
    private Integer beforeMute; // only while it is muted

    abstract int max();

    int volume() { return volume; }

    void change(int by) {
        volume = Math.max(0, Math.min(max(), volume + by));
        beforeMute = null;
    }

    void toggleMute() {
        Integer muted = beforeMute == null ? volume : null;
        volume = beforeMute == null ? 0 : beforeMute;
        beforeMute = muted;
    }
}

class Radio extends Device {
    int max() { return 10; }
}

class Television extends Device {
    int max() { return 100; }
}

abstract class Remote {
    Device device; // the bridge

    Remote(Device device) { this.device = device; }

    protected abstract int step();

    boolean press(String button) {
        switch (button) {
            case "up" -> device.change(step());
            case "down" -> device.change(-step());
            default -> { return false; }
        }
        return true;
    }
}

class SimpleRemote extends Remote {
    SimpleRemote(Device device) { super(device); }

    protected int step() { return 1; }
}

class SmartRemote extends Remote {
    SmartRemote(Device device) { super(device); }

    protected int step() { return 5; }

    @Override
    boolean press(String button) {
        if (!button.equals("mute")) return super.press(button);
        device.toggleMute();
        return true;
    }
}

class RemoteDesk {
    private final Map<String, Device> devices = Map.of("radio", new Radio(), "tv", new Television());
    private Remote remote;

    public RemoteDesk(String remote, String device) { this.remote = make(remote, devices.get(device)); }

    private static Remote make(String kind, Device device) { return kind.equals("simple") ? new SimpleRemote(device) : new SmartRemote(device); }

    public int press(String button) { return remote.press(button) ? remote.device.volume() : -1; }
    public void connect(String device) { remote.device = devices.get(device); }
    public void swap(String kind) { remote = make(kind, remote.device); }
}
```

## Tests
```js
return [['simple', 'tv', 25], ['smart', 'radio', 100], ['smart', 'tv', 400]].map(([remote, device, count]) => [[remote, device], callsOf(r, count, [[7, () => `press ${r.pick(['up', 'up', 'up', 'down', 'mute'])}`], [1, () => `connect ${r.pick(['radio', 'tv'])}`], [1, () => `swap ${r.pick(['simple', 'smart'])}`]])]);
```
=====
# Composite: Boxes in Boxes
easy | Tree, Depth-First Search
class BoxStore()
box(string name, string into) bool
item(string name, int price, string into) bool
price(string name) int
count(string name) int

**What it is for.** Objects form a tree, and whoever uses them doesn't want to know whether there is one thing or a whole branch. So single things and groups have the same interface, and a group passes each call on to what is in it.

```mermaid
classDiagram
    class Thing {
        <<interface>>
        +price() int
        +count() int
    }
    class Item {
        -int price
    }
    class Box {
        -List~Thing~ content
        +add(thing)
    }
    Thing <|.. Item
    Thing <|.. Box
    Box "1" o-- "*" Thing
```

**When to use it.** For folders and files, menus with submenus, groups of shapes, departments of a company, or a page made of parts. **When not to:** if the tree always has two levels and both do different things.

### Your task

A store has one box with the name `store` at first, and everything is somewhere in it.

- `box(name, into)`: puts a new empty box into another one. Return `false` if the name is taken, or if `into` is no box.
- `item(name, price, into)`: the same for an item with a price.
- `price(name)`: the price of an item, or of all items in a box and in all boxes in it. Each box costs 2 on its own. It is `-1` if there is nothing with this name. The `store` is a box, too.
- `count(name)`: how many items are in a box and in all boxes in it. It is `1` for an item, and `-1` if there is nothing with this name.

## Sample
[]
box gifts store
item book 15 gifts
box small gifts
item ring 200 small
item pen 3 book
price small
price gifts
count gifts
price store
count ring
count sock

## Checklist
- Nobody asks whether something is a box before calling `price` or `count`
- The cost of a box is in the class `Box`
- It works at any depth

## Design
`Box.price` adds 2 to the prices of its content. It doesn't matter to it whether these are items or boxes: they answer for themselves. There is no loop over levels, and no `if` for the kind.

**Where does `add` belong?** In the common interface, everything can be treated the same, but adding something to an item fails only when the program runs. Only in `Box`, the compiler finds this mistake, and we chose that.

## Python
```python
class Item:
    def __init__(self, price):
        self.cost = price

    def price(self):
        return self.cost

    def count(self):
        return 1


class Box:
    def __init__(self):
        self.content = []

    def price(self):
        return 2 + sum(thing.price() for thing in self.content)

    def count(self):
        return sum(thing.count() for thing in self.content)


class BoxStore:
    def __init__(self):
        self.things = {"store": Box()}

    def put(self, name, thing, into):
        box = self.things.get(into)
        if name in self.things or not isinstance(box, Box):
            return False
        self.things[name] = thing
        box.content.append(thing)
        return True

    def box(self, name, into):
        return self.put(name, Box(), into)

    def item(self, name, price, into):
        return self.put(name, Item(price), into)

    def price(self, name):
        return self.things[name].price() if name in self.things else -1

    def count(self, name):
        return self.things[name].count() if name in self.things else -1
```

## Java
```java
interface Thing {
    int price();
    int count();
}

record Item(int price) implements Thing {
    public int count() { return 1; }
}

class Box implements Thing {
    private static final int OWN_PRICE = 2;
    private final List<Thing> content = new ArrayList<>();

    void add(Thing thing) { content.add(thing); }
    public int price() { return OWN_PRICE + content.stream().mapToInt(Thing::price).sum(); }
    public int count() { return content.stream().mapToInt(Thing::count).sum(); }
}

class BoxStore {
    private final Map<String, Thing> things = new HashMap<>(Map.of("store", new Box()));

    public BoxStore() {}

    private boolean put(String name, Thing thing, String into) {
        if (things.containsKey(name) || !(things.get(into) instanceof Box box)) return false;
        box.add(thing);
        things.put(name, thing);
        return true;
    }

    public boolean box(String name, String into) { return put(name, new Box(), into); }
    public boolean item(String name, int price, String into) { return put(name, new Item(price), into); }
    public int price(String name) { return things.containsKey(name) ? things.get(name).price() : -1; }
    public int count(String name) { return things.containsKey(name) ? things.get(name).count() : -1; }
}
```

## Tests
```js
return [[5, 25], [20, 100], [80, 400]].map(([n, count]) => {
    const name = () => `t${r.int(1, n)}`, into = () => r.chance(0.3) ? 'store' : name();
    return [[], callsOf(r, count, [[3, () => `box ${name()} ${into()}`], [3, () => `item ${name()} ${r.int(1, 500)} ${into()}`], [2, () => `price ${into()}`], [2, () => `count ${into()}`]])];
});
```
