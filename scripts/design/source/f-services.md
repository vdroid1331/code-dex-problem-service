# Ride Sharing
medium | Strategy, State
class RideSharing(int base, int perKm)
driver(string name, string car, int x, int y) void
ask(string rider, string car, int x, int y) string
cancel(string rider) bool
finish(string rider, int x, int y, int stars) int
rating(string driver) int

Write a service that brings drivers and riders together. A city is a grid, and the distance between two points is the difference of their `x` plus the difference of their `y`, in kilometers.

- `driver(name, car, x, y)`: a driver with a car of the kind `small`, `large` or `luxury` is at this point, and is free. If the driver is known already, the car and the point are new, and the rating stays. This is never called for somebody who is on a ride.
- `ask(rider, car, x, y)`: the rider stands here, and wants this kind of car. The nearest free driver with such a car comes. Of several, it is the one with the better rating, and after that, the one whose name comes first in the alphabet. Return the name, `riding` if the rider has a ride already, or `none` if there is no such driver.
- `cancel(rider)`: ends the ride without a price and without stars. The driver is free again at the point where the rider stood. Return whether there was a ride.
- `finish(rider, x, y, stars)`: the ride is over at this point, and the driver is free here. The rider gives 1 to 5 stars. Return the price, or `-1` if there is no ride. It is `base + perKm * distance`, from where the rider stood to here, for a small car. A large one costs one and a half times as much, and a luxury one three times, rounded down.
- `rating(driver)`: the average of all stars times 100, rounded down, such as `466`. It is `0` for somebody without stars or an unknown driver.

## Sample
[50, 10]
driver dan small 0 0
driver eve small 4 0
driver fay large 1 1
ask ann small 2 0
ask ann small 2 0
ask bob small 2 0
ask cat small 2 0
finish ann 10 5 4
rating dan
cancel bob
ask cat small 6 2
finish cat 6 2 5
ask bob small 8 3
ask dan large 0 0
finish dan 0 7 3
rating fay

## Checklist
- Who comes is decided by one rule that could be replaced, for example by the time to get there
- The price is its own class or method, and a surcharge at night would fit in
- A ride is an object with its rider, its driver and its beginning
- A driver is either free or on a ride, and this is stored once
- The kinds of cars know their factor, and there is no `if` for each kind
- It is clear what would have to change for a million drivers

## Design
```mermaid
classDiagram
    class RideSharing {
        -Matching matching
        -Pricing pricing
        +ask(rider, car, x, y) String
        +finish(rider, x, y, stars) int
    }
    class Matching {
        <<interface>>
        +choose(drivers, request) Optional~Driver~
    }
    class Pricing {
        <<interface>>
        +price(ride, end) int
    }
    class Driver {
        +name
        +car
        +place
        +isFree
        +rating() int
    }
    class Ride {
        +driver
        +start
    }
    RideSharing --> Matching
    RideSharing --> Pricing
    RideSharing "1" o-- "*" Driver
    RideSharing "1" o-- "*" Ride
    Ride --> Driver
```

- **Two strategies**, matching and pricing, because these are the two things that the business changes every month.
- **Many drivers:** nobody compares a rider with all of them. Divide the map into cells, and look at the cell of the rider and those around it.
- **Questions that often follow:** two riders who get the same driver at the same moment (taking a driver has to be atomic), drivers who say no (ask the next one after some seconds), and sharing a car with others.

## Python
```python
FACTORS = {"small": 2, "large": 3, "luxury": 6}  # in halves


class Driver:
    def __init__(self, name):
        self.name, self.stars, self.count = name, 0, 0

    def rating(self):
        return self.stars * 100 // self.count if self.count else 0


class RideSharing:
    def __init__(self, base, per_km):
        self.base, self.per_km = base, per_km
        self.drivers, self.rides = {}, {}

    def driver(self, name, car, x, y):
        driver = self.drivers.setdefault(name, Driver(name))
        driver.car, driver.place, driver.is_free = car, (x, y), True

    def ask(self, rider, car, x, y):
        if rider in self.rides:
            return "riding"
        free = [driver for driver in self.drivers.values() if driver.is_free and driver.car == car]
        if not free:
            return "none"
        driver = min(free, key=lambda one: (self.distance(one.place, (x, y)), -one.rating(), one.name))
        driver.is_free = False
        self.rides[rider] = (driver, (x, y))
        return driver.name

    def distance(self, a, b):
        return abs(a[0] - b[0]) + abs(a[1] - b[1])

    def cancel(self, rider):
        if rider not in self.rides:
            return False
        driver, driver.place = self.rides.pop(rider)
        driver.is_free = True
        return True

    def finish(self, rider, x, y, stars):
        if rider not in self.rides:
            return -1
        driver, start = self.rides.pop(rider)
        driver.place, driver.is_free = (x, y), True
        driver.stars += stars
        driver.count += 1
        return (self.base + self.per_km * self.distance(start, (x, y))) * FACTORS[driver.car] // 2

    def rating(self, driver):
        return self.drivers[driver].rating() if driver in self.drivers else 0
```

## Java
```java
enum Car {
    SMALL(100), LARGE(150), LUXURY(300);

    final int percent;

    Car(int percent) { this.percent = percent; }
}

record Place(int x, int y) {
    int distanceTo(Place other) { return Math.abs(x - other.x) + Math.abs(y - other.y); }
}

class Driver {
    final String name;
    Car car;
    Place place;
    boolean isFree;
    private int stars = 0, count = 0;

    Driver(String name) { this.name = name; }

    void waitAt(Place place) {
        this.place = place;
        isFree = true;
    }

    void rate(int given) {
        stars += given;
        count++;
    }

    int rating() { return count == 0 ? 0 : stars * 100 / count; }
}

record Ride(Driver driver, Place start) {}

interface Matching {
    Optional<Driver> choose(Collection<Driver> drivers, Car car, Place place);
}

class NearestDriver implements Matching {
    public Optional<Driver> choose(Collection<Driver> drivers, Car car, Place place) {
        return drivers.stream().filter(driver -> driver.isFree && driver.car == car)
            .min(Comparator.<Driver>comparingInt(driver -> driver.place.distanceTo(place)).thenComparingInt(driver -> -driver.rating()).thenComparing(driver -> driver.name));
    }
}

interface Pricing {
    int price(Ride ride, Place end);
}

record PricePerKm(int base, int perKm) implements Pricing {
    public int price(Ride ride, Place end) { return (base + perKm * ride.start().distanceTo(end)) * ride.driver().car.percent / 100; }
}

class RideSharing {
    private final Matching matching = new NearestDriver();
    private final Pricing pricing;
    private final Map<String, Driver> drivers = new HashMap<>();
    private final Map<String, Ride> rides = new HashMap<>();

    public RideSharing(int base, int perKm) { pricing = new PricePerKm(base, perKm); }

    public void driver(String name, String car, int x, int y) {
        Driver driver = drivers.computeIfAbsent(name, Driver::new);
        driver.car = Car.valueOf(car.toUpperCase());
        driver.waitAt(new Place(x, y));
    }

    public String ask(String rider, String car, int x, int y) {
        if (rides.containsKey(rider)) return "riding";
        Place place = new Place(x, y);
        Optional<Driver> driver = matching.choose(drivers.values(), Car.valueOf(car.toUpperCase()), place);
        if (driver.isEmpty()) return "none";
        driver.get().isFree = false;
        rides.put(rider, new Ride(driver.get(), place));
        return driver.get().name;
    }

    public boolean cancel(String rider) {
        Ride ride = rides.remove(rider);
        if (ride == null) return false;
        ride.driver().waitAt(ride.start());
        return true;
    }

    public int finish(String rider, int x, int y, int stars) {
        Ride ride = rides.remove(rider);
        if (ride == null) return -1;
        Place end = new Place(x, y);
        ride.driver().waitAt(end);
        ride.driver().rate(stars);
        return pricing.price(ride, end);
    }

    public int rating(String driver) { return drivers.containsKey(driver) ? drivers.get(driver).rating() : 0; }
}
```

## Tests
```js
return [[3, 4, 5, 40], [6, 8, 10, 150], [20, 25, 30, 500], [60, 50, 100, 900]].map(([drivers, riders, size, count]) => {
    const point = () => `${r.int(0, size)} ${r.int(0, size)}`, rider = () => `r${r.int(1, riders)}`, car = () => r.pick(['small', 'small', 'large', 'luxury']);
    return [[r.int(10, 99), r.int(1, 25)], [...r.many(drivers, i => `driver d${i} ${car()} ${point()}`), ...callsOf(r, count, [
        [5, () => `ask ${rider()} ${car()} ${point()}`], [1, () => `cancel ${rider()}`], [4, () => `finish ${rider()} ${point()} ${r.int(1, 5)}`], [1, () => `rating d${r.int(0, drivers)}`]
    ])]];
});
```
=====
# Food Delivery Orders
medium | State, Observer
class FoodDelivery()
courier(string name) string
order(string customer, int price) int
next(int id) string
cancel(int id) int
status(int id) string
late(string step) int[]

Write how the orders of a restaurant move on, from the kitchen to the customer.

An order goes through these steps, one after the other: `placed`, `accepted`, `cooking`, `ready`, `riding`, `delivered`. Besides these, there is `cancelled`.

- `order(customer, price)`: a new order, which is `placed`. Return its id: 1 for the first one, then 2, and so on.
- `next(id)`: moves the order on by one step, and returns the new one. But from `ready` to `riding` it doesn't go by itself: that happens as soon as there is a courier. So for an order that is `ready`, return `no-courier`. If it is `delivered` or `cancelled`, or there is no such order, return `no`.
- **Couriers:** when an order becomes `ready`, the courier who has been free for the longest time takes it at once, and `next` returns `riding`. If nobody is free, it waits. When an order is `delivered`, its courier is free again.
- `courier(name)`: a new courier, who is free. No name comes twice.
- Whenever a courier becomes free, and orders wait, the courier takes the one that became `ready` first. `courier` returns what the courier does: the id of the order as text, or `free`.
- `cancel(id)`: return how much money the customer gets back. It is the whole price if the order is `placed` or `accepted`, half of it (rounded down) if it is `cooking`, and `0` if it is `ready`. All of these are `cancelled` then. In all other cases, and for an unknown order, return `-1`.
- `status(id)`: the step, with the courier for `riding` and `delivered`, such as `riding:dan`. It is `unknown` if there is no such order.
- `late(step)`: the ids of all orders that are at this step now, the one that has been there for the longest time first.

## Sample
[]
order ann 300
order bob 155
next 1
next 1
cancel 1
next 2
next 2
next 2
status 2
next 2
order cat 90
courier dan
status 2
next 3
next 3
next 3
late ready
next 2
status 3
status 2
cancel 3
courier eve

## Checklist
- The steps and what can follow are written in one place, as data or as classes
- No method checks the step with a comparison of texts that is repeated somewhere else
- That a courier becomes free, and that an order becomes ready, leads to the same method
- What a customer gets back belongs to the step, and not to a chain of `if` in `cancel`
- Customers could be told about each step without changing the steps
- An order can never have two couriers, and a courier never two orders

## Design
```mermaid
stateDiagram-v2
    [*] --> placed
    placed --> accepted
    accepted --> cooking
    cooking --> ready
    ready --> riding: a courier is free
    riding --> delivered
    placed --> cancelled: all money back
    accepted --> cancelled: all money back
    cooking --> cancelled: half of it
    ready --> cancelled: nothing
```

```mermaid
classDiagram
    class FoodDelivery {
        -Queue~Order~ ready
        -Queue~String~ free
        +next(id) String
    }
    class Order {
        +price
        +courier
        -Step step
    }
    class Step {
        <<enumeration>>
        +next() Step
        +backPercent
    }
    FoodDelivery "1" *-- "*" Order
    Order --> Step
```

- **A state machine.** With few differences between the steps, an enum with the next step and the share of the money is enough. With more behavior for each step, use the State pattern, with one class for each.
- **Two queues that meet.** Orders that are ready wait in one, couriers who are free in the other, and at most one of them isn't empty. A single method `match` takes one from each.
- **Questions that often follow:** choosing the courier who is the nearest, several orders for one courier, and telling the customer (an observer on each change of the step).

## Python
```python
from collections import deque

STEPS = ["placed", "accepted", "cooking", "ready", "riding", "delivered"]
BACK = {"placed": 100, "accepted": 100, "cooking": 50, "ready": 0}


class FoodDelivery:
    def __init__(self):
        self.orders, self.time = {}, 0
        self.ready, self.free = deque(), deque()

    def set(self, order, step):
        self.time += 1
        order["step"], order["since"] = step, self.time

    def match(self):
        if self.ready and self.free:
            order = self.orders[self.ready.popleft()]
            order["courier"] = self.free.popleft()
            self.set(order, "riding")

    def courier(self, name):
        self.free.append(name)
        waiting = self.ready[0] if self.ready else None
        self.match()
        return str(waiting) if waiting else "free"

    def order(self, customer, price):
        number = len(self.orders) + 1
        self.orders[number] = {"price": price}
        self.set(self.orders[number], "placed")
        return number

    def next(self, number):
        order = self.orders.get(number)
        if not order or order["step"] in ("delivered", "cancelled"):
            return "no"
        if order["step"] == "ready":
            return "no-courier"
        self.set(order, STEPS[STEPS.index(order["step"]) + 1])
        if order["step"] == "ready":
            self.ready.append(number)
            self.match()
        elif order["step"] == "delivered":
            self.free.append(order["courier"])
            self.match()
        return order["step"]

    def cancel(self, number):
        order = self.orders.get(number)
        if not order or order["step"] not in BACK:
            return -1
        back = order["price"] * BACK[order["step"]] // 100
        if order["step"] == "ready":
            self.ready.remove(number)
        self.set(order, "cancelled")
        return back

    def status(self, number):
        order = self.orders.get(number)
        if not order:
            return "unknown"
        return order["step"] + (":" + order["courier"] if "courier" in order else "")

    def late(self, step):
        return sorted((number for number, order in self.orders.items() if order["step"] == step), key=lambda number: self.orders[number]["since"])
```

## Java
```java
enum Step {
    DELIVERED(null, -1), RIDING(DELIVERED, -1), READY(RIDING, 0), COOKING(READY, 50), ACCEPTED(COOKING, 100), PLACED(ACCEPTED, 100), CANCELLED(null, -1);

    final Step next;
    /** How much of the price the customer gets back, in percent. Below 0, it can't be cancelled. */
    final int back;

    Step(Step next, int back) {
        this.next = next;
        this.back = back;
    }

    @Override
    public String toString() { return name().toLowerCase(); }
}

class Order {
    final int id, price;
    Step step = Step.PLACED;
    String courier;

    Order(int id, int price) {
        this.id = id;
        this.price = price;
    }
}

class FoodDelivery {
    private final Map<Integer, Order> orders = new HashMap<>();
    /** The orders at each step, in the order in which they came there. */
    private final Map<Step, LinkedHashSet<Order>> bySteps = new EnumMap<>(Step.class);
    private final Queue<String> free = new ArrayDeque<>();

    public FoodDelivery() {
        for (Step step : Step.values()) bySteps.put(step, new LinkedHashSet<>());
    }

    private void move(Order order, Step step) {
        bySteps.get(order.step).remove(order);
        order.step = step;
        bySteps.get(step).add(order);
    }

    /** Called when an order is ready, and when a courier is free. */
    private Optional<Order> match() {
        if (free.isEmpty() || bySteps.get(Step.READY).isEmpty()) return Optional.empty();
        Order order = bySteps.get(Step.READY).iterator().next();
        order.courier = free.poll();
        move(order, Step.RIDING);
        return Optional.of(order);
    }

    public String courier(String name) {
        free.add(name);
        return match().map(order -> String.valueOf(order.id)).orElse("free");
    }

    public int order(String customer, int price) {
        Order order = new Order(orders.size() + 1, price);
        orders.put(order.id, order);
        move(order, Step.PLACED);
        return order.id;
    }

    public String next(int id) {
        Order order = orders.get(id);
        if (order == null || order.step.next == null) return "no";
        if (order.step == Step.READY) return "no-courier";
        move(order, order.step.next);
        if (order.step == Step.DELIVERED) free.add(order.courier);
        match();
        return order.step.toString();
    }

    public int cancel(int id) {
        Order order = orders.get(id);
        if (order == null || order.step.back < 0) return -1;
        int back = order.price * order.step.back / 100;
        move(order, Step.CANCELLED);
        return back;
    }

    public String status(int id) {
        Order order = orders.get(id);
        if (order == null) return "unknown";
        return order.courier == null ? order.step.toString() : order.step + ":" + order.courier;
    }

    public int[] late(String step) { return bySteps.get(Step.valueOf(step.toUpperCase())).stream().mapToInt(order -> order.id).toArray(); }
}
```

## Tests
```js
const STEPS = ['placed', 'accepted', 'cooking', 'ready', 'riding', 'delivered', 'cancelled'];
return [[1, 40], [3, 150], [6, 500], [15, 900]].map(([couriers, count]) => {
    let orders = 0, come = 0;
    const id = () => Math.max(1, orders - r.int(r.chance(0.03) ? -1 : 0, 9));
    return [[], callsOf(r, count, [
        [2, () => `order c${r.int(1, 9)} ${r.int(1, 999)}`].map((part, i) => i === 0 ? part : () => { orders++; return part(); }),
        [9, () => `next ${id()}`], [1, () => `cancel ${id()}`], [2, () => `status ${id()}`], [1, () => `late ${r.pick(STEPS)}`], [1, () => come < couriers && r.chance(0.4) ? `courier d${++come}` : null]
    ])];
});
```
=====
# Live Scoreboard for Cricket
medium | Observer, State
class CricketBoard(string[] batters, int overs)
ball(string what) string
score() string
batter(string name) string
strike() string
pair() int

Write the board that shows one innings of a cricket match, in which one team bats. The batters come in the order of the list, and the first two begin. The first one faces the first ball, which means being on strike.

- `ball(what)`: what happened with a ball:
  - `0`, `1`, `2`, `3`, `4` or `6`: so many runs for the batter on strike and for the team. After `1` and `3`, the two batters have changed places, so the other one is on strike.
  - `out`: the batter on strike is out, and the next one of the list comes in, on strike.
  - `wide` or `no`: a ball that doesn't count. The team gets one run, but no batter does.

  Return `over` if the innings was over before this ball. Otherwise return `end` if it is now, and `play` if not. An innings is over after `overs` overs, or when only one batter is left who isn't out.
- After every 6 balls that count, an over is complete, and the batters are on the other side: the one who wasn't on strike is now.
- `score()`: such as `45/2_6.3`: runs, batters who are out, complete overs, and balls of the next one.
- `batter(name)`: such as `23_17_out`: the runs of the batter, the balls that count which this batter faced, and `out`, `in` for one of the two who play, or `waiting`.
- `strike()`: who faces the next ball, or `none` if the innings is over.
- `pair()`: the runs of the team, also those without a batter, since the last one was out, or since the beginning.

## Sample
[["ann", "bob", "cat", "dan"], 2]
ball 1
ball 4
ball wide
strike
ball out
ball 3
batter ann
ball 2
ball 0
strike
score
pair
ball out
batter dan
ball out
ball 1
score
strike

## Checklist
- A ball is turned into its effects in one place, and all numbers follow from there
- The runs of a batter and those of the team can't become different by mistake
- Changing the strike is one method, used after odd runs and at the end of an over
- What is shown as text is apart from what is calculated
- Other boards (a phone, a TV) could listen without changing `ball`
- It would be possible to take the last ball back

## Design
```mermaid
classDiagram
    class CricketBoard {
        -Innings innings
        +ball(what) String
        +score() String
    }
    class Innings {
        -List~Batter~ batters
        -int runs
        -int balls
        +add(ball)
        +isOver() bool
    }
    class Batter {
        +name
        +runs
        +balls
        +state
    }
    class Listener {
        <<interface>>
        +onBall(innings)
    }
    CricketBoard *-- Innings
    Innings "1" *-- "2..*" Batter
    Innings --> Listener : tells
```

- **The balls are the truth**, and everything else follows from them. If you store the list of balls, you can take one back, show any moment of the match again, and add numbers that nobody thought of before. This is called event sourcing.
- **Boards are observers.** Each one is told after a ball, and decides itself what it shows.
- **Questions that often follow:** the second innings with a target, statistics for bowlers, and a million people who watch at the same time (send the change, and not the whole board).

## Python
```python
class Batter:
    def __init__(self):
        self.runs, self.balls, self.state = 0, 0, "waiting"


class CricketBoard:
    def __init__(self, batters, overs):
        self.names, self.limit = batters, overs * 6
        self.batters = {name: Batter() for name in batters}
        self.runs = self.balls = self.outs = self.since = 0
        self.playing = batters[:2]  # the first one is on strike
        for name in self.playing:
            self.batters[name].state = "in"

    def is_over(self):
        return self.balls == self.limit or self.outs == len(self.names) - 1

    def ball(self, what):
        if self.is_over():
            return "over"
        if what in ("wide", "no"):
            self.runs += 1
            self.since += 1
            return "play"
        batter = self.batters[self.playing[0]]
        batter.balls += 1
        self.balls += 1
        if what == "out":
            batter.state = "out"
            self.outs += 1
            self.since = 0
            if self.outs + 1 < len(self.names):
                self.playing[0] = self.names[self.outs + 1]
                self.batters[self.playing[0]].state = "in"
        else:
            runs = int(what)
            batter.runs += runs
            self.runs += runs
            self.since += runs
            if runs % 2:
                self.playing.reverse()
        if self.balls % 6 == 0:
            self.playing.reverse()
        return "end" if self.is_over() else "play"

    def score(self):
        return f"{self.runs}/{self.outs}_{self.balls // 6}.{self.balls % 6}"

    def batter(self, name):
        batter = self.batters[name]
        return f"{batter.runs}_{batter.balls}_{batter.state}"

    def strike(self):
        return "none" if self.is_over() else self.playing[0]

    def pair(self):
        return self.since
```

## Java
```java
class Batter {
    enum State { WAITING, IN, OUT }

    final String name;
    int runs = 0, balls = 0;
    State state = State.WAITING;

    Batter(String name) { this.name = name; }

    @Override
    public String toString() { return runs + "_" + balls + "_" + state.name().toLowerCase(); }
}

/** The rules, without any text. */
class Innings {
    private static final int BALLS = 6;
    final Map<String, Batter> batters = new HashMap<>();
    private final Iterator<String> waiting;
    private final int last, limit;
    Batter striker, other;
    int runs = 0, balls = 0, outs = 0, pair = 0;

    Innings(List<String> names, int overs) {
        names.forEach(name -> batters.put(name, new Batter(name)));
        waiting = names.iterator();
        last = names.size() - 1;
        limit = overs * BALLS;
        striker = comeIn();
        other = comeIn();
    }

    private Batter comeIn() {
        Batter batter = batters.get(waiting.next());
        batter.state = Batter.State.IN;
        return batter;
    }

    boolean isOver() { return balls == limit || outs == last; }

    void addExtra() {
        runs++;
        pair++;
    }

    void addRuns(int scored) {
        striker.runs += scored;
        runs += scored;
        pair += scored;
        Batter facing = striker;
        if (scored % 2 == 1) swap();
        countBall(facing);
    }

    void addOut() {
        Batter facing = striker;
        facing.state = Batter.State.OUT;
        outs++;
        pair = 0;
        if (waiting.hasNext()) striker = comeIn();
        countBall(facing);
    }

    private void countBall(Batter facing) {
        facing.balls++;
        if (++balls % BALLS == 0) swap();
    }

    private void swap() {
        Batter before = striker;
        striker = other;
        other = before;
    }

    String overs() { return balls / BALLS + "." + balls % BALLS; }
}

class CricketBoard {
    private final Innings innings;

    public CricketBoard(String[] batters, int overs) { innings = new Innings(List.of(batters), overs); }

    public String ball(String what) {
        if (innings.isOver()) return "over";
        switch (what) {
            case "wide", "no" -> innings.addExtra();
            case "out" -> innings.addOut();
            default -> innings.addRuns(Integer.parseInt(what));
        }
        return innings.isOver() ? "end" : "play";
    }

    public String score() { return innings.runs + "/" + innings.outs + "_" + innings.overs(); }
    public String batter(String name) { return innings.batters.get(name).toString(); }
    public String strike() { return innings.isOver() ? "none" : innings.striker.name; }
    public int pair() { return innings.pair; }
}
```

## Tests
```js
return [[3, 3, 30, 0.1], [11, 5, 80, 0.05], [11, 20, 300, 0.06], [11, 50, 700, 0.02]].map(([n, overs, count, out]) => {
    const names = r.many(n, i => `p${i}`);
    return [[names, overs], callsOf(r, count, [
        [6, () => `ball ${r.chance(out) ? 'out' : r.pick(['0', '0', '1', '1', '1', '2', '3', '4', '6', 'wide', 'no'])}`], [1, () => 'score'], [1, () => `batter ${r.pick(names.slice(0, count < 100 ? 4 : n))}`], [1, () => 'strike'], [1, () => 'pair']
    ])];
});
```
=====
# Roles and Permissions
medium | Composite, Depth-First Search
class AccessControl()
role(string name, string[] parents) bool
allow(string role, string permission) void
deny(string role, string permission) void
give(string user, string role) bool
take(string user, string role) bool
can(string user, string permission) bool
users(string permission) string[]

Write who may do what in a system. Permissions have parts with dots between them, such as `orders.read` or `orders.items.delete`.

- `role(name, parents)`: a new role that has everything of its parents. For a role without parents, it is `[none]`. Return `false`, and make nothing, if there is such a role already, or if one of the parents doesn't exist.
- `allow(role, permission)` and `deny(role, permission)`: a rule for a role that exists. Here, `*` can stand at the end for one or more parts. So `orders.*` fits `orders.read` and `orders.items.delete`, but not `orders`. And `*` fits everything.
- `give(user, role)`: the user has this role now. A user can have several. Return `false` if there is no such role, or if the user has it already.
- `take(user, role)`: the user doesn't have it any more. Return whether the user had it. It doesn't matter here what the user has through other roles.
- `can(user, permission)`: look at all rules of all roles of the user, also those of their parents, of the parents of these, and so on. If one that fits denies it, the answer is no. Otherwise it is yes if one that fits allows it, and no if none fits.
- `users(permission)`: all users who can do this, sorted by the alphabet.

## Sample
[]
role reader [none]
allow reader orders.read
role clerk [reader]
allow clerk orders.*
deny clerk orders.items.delete
role boss [clerk,nobody]
role boss [clerk]
allow boss *
give ann boss
give bob clerk
give bob clerk
can ann users.add
can ann orders.items.delete
can bob orders.items.add
can bob orders
give cat reader
users orders.read
take bob clerk
can bob orders.read

## Checklist
- A rule knows whether it fits. Nobody else splits permissions
- That a denial is stronger is written in one place
- Parents are followed at any depth, and a role that is reached twice is no problem
- There can be no circle of roles, and it is clear why
- Code that asks only uses `can`, and never the names of roles
- What makes the answers fast could be added inside, without changing who uses it

## Design
```mermaid
classDiagram
    class AccessControl {
        -Map~String, Role~ roles
        -Map~String, Role[]~ users
        +can(user, permission) bool
    }
    class Role {
        +name
        -List~Role~ parents
        -List~Rule~ rules
        +allRules() Stream~Rule~
    }
    class Rule {
        -pattern
        +isAllowed
        +fits(permission) bool
    }
    AccessControl "1" *-- "*" Role
    Role --> Role : parents
    Role "1" *-- "*" Rule
```

- **Ask for permissions, and not for roles.** `can(user, "orders.delete")` stays right when the company invents another role. `if (user.isAdmin())` has to be found and changed everywhere.
- **A denial always wins.** So the order of the rules doesn't matter, and nobody gets a right by accident because of one more role.
- **No circles:** a parent has to exist before its child. If parents could be changed later, you would have to look for a circle each time.
- **Questions that often follow:** rights for a single thing ("only their own orders": a rule with a condition), and answers that are asked a thousand times per second (store the rules of each user, and clear them on every change).

## Python
```python
class AccessControl:
    def __init__(self):
        self.parents, self.rules, self.roles = {}, {}, {}

    def role(self, name, parents):
        parents = [] if parents == ["none"] else parents
        if name in self.parents or any(parent not in self.parents for parent in parents):
            return False
        self.parents[name], self.rules[name] = parents, []
        return True

    def allow(self, role, permission):
        self.rules[role].append((permission, True))

    def deny(self, role, permission):
        self.rules[role].append((permission, False))

    def give(self, user, role):
        if role not in self.parents or role in self.roles.get(user, ()):
            return False
        self.roles.setdefault(user, set()).add(role)
        return True

    def take(self, user, role):
        if role not in self.roles.get(user, ()):
            return False
        self.roles[user].remove(role)
        return True

    def can(self, user, permission):
        seen, stack, allowed = set(), list(self.roles.get(user, ())), False
        while stack:
            role = stack.pop()
            if role in seen:
                continue
            seen.add(role)
            stack += self.parents[role]
            for pattern, is_allowed in self.rules[role]:
                if pattern == permission or (pattern[-1] == "*" and permission.startswith(pattern[:-1])):
                    if not is_allowed:
                        return False
                    allowed = True
        return allowed

    def users(self, permission):
        return sorted(user for user in self.roles if self.can(user, permission))
```

## Java
```java
record Rule(String pattern, boolean isAllowed) {
    boolean fits(String permission) {
        return pattern.endsWith("*") ? permission.startsWith(pattern.substring(0, pattern.length() - 1)) : pattern.equals(permission);
    }
}

class Role {
    private final List<Role> parents;
    final List<Rule> rules = new ArrayList<>();

    Role(List<Role> parents) { this.parents = parents; }

    /** With all roles above it. */
    void collect(Set<Role> found) {
        if (found.add(this)) parents.forEach(parent -> parent.collect(found));
    }
}

class AccessControl {
    private final Map<String, Role> roles = new HashMap<>();
    private final TreeMap<String, Set<Role>> users = new TreeMap<>();

    public AccessControl() {}

    public boolean role(String name, String[] parents) {
        List<String> above = parents[0].equals("none") ? List.of() : List.of(parents);
        if (roles.containsKey(name) || !roles.keySet().containsAll(above)) return false;
        roles.put(name, new Role(above.stream().map(roles::get).toList()));
        return true;
    }

    public void allow(String role, String permission) { roles.get(role).rules.add(new Rule(permission, true)); }
    public void deny(String role, String permission) { roles.get(role).rules.add(new Rule(permission, false)); }

    public boolean give(String user, String role) { return roles.containsKey(role) && users.computeIfAbsent(user, name -> new HashSet<>()).add(roles.get(role)); }
    public boolean take(String user, String role) { return roles.containsKey(role) && users.containsKey(user) && users.get(user).remove(roles.get(role)); }

    public boolean can(String user, String permission) {
        Set<Role> all = new HashSet<>();
        users.getOrDefault(user, Set.of()).forEach(role -> role.collect(all));
        List<Rule> fitting = all.stream().flatMap(role -> role.rules.stream()).filter(rule -> rule.fits(permission)).toList();
        return !fitting.isEmpty() && fitting.stream().allMatch(Rule::isAllowed);
    }

    public String[] users(String permission) { return users.keySet().stream().filter(user -> can(user, permission)).toArray(String[]::new); }
}
```

## Tests
```js
return [[3, 3, 40], [6, 5, 150], [15, 10, 500], [40, 20, 800]].map(([roles, users, count]) => {
    const things = ['orders', 'users', 'bills'], actions = ['read', 'add', 'delete', 'items.add', 'items.delete'];
    const permission = () => `${r.pick(things)}.${r.pick(actions)}`, role = () => `r${r.int(0, roles - 1)}`, user = () => `u${r.int(1, users)}`;
    const make = i => i === 0 || r.chance(0.3) ? `role r${i} [none]` : `role r${i} [${[...new Set(r.many(r.int(1, 2), () => `r${r.int(0, i - 1)}`))]}]`;
    return [[], [...r.many(roles, make), `role r0 [none]`, `role r${roles} [nobody]`, ...callsOf(r, count, [
        [2, () => `allow ${role()} ${r.chance(0.25) ? `${r.pick(things)}.*` : permission()}`], [1, () => r.chance(0.4) ? `deny ${role()} ${r.chance(0.1) ? `${r.pick(things)}.items.*` : permission()}` : null],
        [3, () => `give ${user()} ${r.chance(0.05) ? 'nobody' : role()}`], [3, () => `take ${user()} ${role()}`], [6, () => `can ${user()} ${r.chance(0.05) ? r.pick(things) : permission()}`], [2, () => `users ${permission()}`]
    ])]];
});
```
