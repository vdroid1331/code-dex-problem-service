# Parking Lot
medium | Strategy, Object-Oriented Programming
class ParkingLot(int[] motorcycles, int[] cars, int[] trucks)
enter(string plate, string kind, int time) string
leave(string plate, int time) int
vacant(string kind) int
find(string plate) string

Write the software of a parking lot with several floors. Floor `i`, counted from 0, has `motorcycles[i]` spots for motorcycles, `cars[i]` for cars and `trucks[i]` for trucks. The spots of each kind on a floor have the numbers 1, 2, 3 and so on.

- `enter(plate, kind, time)`: a vehicle of the kind `motorcycle`, `car` or `truck` arrives. It gets a spot of its own kind on the lowest floor that has one free, and there the one with the lowest number. If there is none, a motorcycle may take a spot for cars, and a car one for trucks, in the same order. Return the spot, such as `0-car-3`: the floor, the kind of the spot and its number. Return `full` if there is no spot, and `inside` if this plate is parked already.
- `leave(plate, time)`: the vehicle leaves, and the spot is free again. Return what it pays, or `-1` if it isn't here.
- `vacant(kind)`: how many spots of this kind are free on all floors together.
- `find(plate)`: the spot of a vehicle, or `none`.

Each hour that has begun costs 10 for a motorcycle, 20 for a car and 50 for a truck. At least one hour is paid. What counts is the vehicle, not the spot. Times are in minutes and never go back.

## Sample
[[1, 0], [1, 1], [0, 1]]
enter KA01 motorcycle 0
enter KA02 motorcycle 5
find KA02
enter KA03 car 10
enter KA04 car 20
enter KA05 car 30
vacant car
leave KA02 65
leave KA03 71
enter KA05 truck 80
leave KA09 90

## Checklist
- Vehicles and spots are classes or records of their own, not loose strings in one large class
- What a vehicle costs is in one place, so a new price doesn't change how spots are found
- Which spots a vehicle may use is data or a method, not an `if` for each kind in `enter`
- A new kind of vehicle needs no change in the code that finds a spot
- The state of a spot is kept once, and not also as a counter that can become wrong
- Finding a vehicle by its plate doesn't search all floors

## Design
The lot itself does little: it asks each floor for a spot, and remembers a ticket for each plate. What can change is behind small types.

```mermaid
classDiagram
    class ParkingLot {
        -List~Spot~ spots
        -Map~String, Ticket~ tickets
        +enter(plate, kind, time) String
        +leave(plate, time) int
    }
    class VehicleKind {
        <<enumeration>>
        +pricePerHour
        +fitsInto()
    }
    class Spot {
        +floor
        +kind
        +number
        +isFree
    }
    class Ticket {
        +kind
        +spot
        +since
        +price(until) int
    }
    ParkingLot "1" *-- "*" Spot
    ParkingLot "1" o-- "*" Ticket
    Ticket --> Spot
    Ticket --> VehicleKind
    VehicleKind --> Spot : may use
```

- **The kinds know their rules.** Each one has its price and the kinds of spots that it may use, in order. Another kind, such as a bus, is one more line.
- **A ticket calculates the price**, because it knows when the vehicle came. If prices depend on the day or on a membership, give the ticket a `Pricing` interface instead: that is the Strategy pattern.
- **Questions that often follow:** several entrances at once (then taking a spot has to be atomic), spots for electric cars, and lots with a million spots (then keep a heap of free spots for each kind, instead of a list).

## Python
```python
class Spot:
    def __init__(self, floor, kind, number):
        self.floor, self.kind, self.number, self.is_free = floor, kind, number, True

    def __str__(self):
        return f"{self.floor}-{self.kind}-{self.number}"


RULES = {"motorcycle": (10, ["motorcycle", "car"]), "car": (20, ["car", "truck"]), "truck": (50, ["truck"])}


class ParkingLot:
    def __init__(self, motorcycles, cars, trucks):
        self.spots = {}
        for kind, counts in (("motorcycle", motorcycles), ("car", cars), ("truck", trucks)):
            self.spots[kind] = [Spot(floor, kind, n + 1) for floor, count in enumerate(counts) for n in range(count)]
        self.tickets = {}

    def enter(self, plate, kind, time):
        if plate in self.tickets:
            return "inside"
        for usable in RULES[kind][1]:
            for spot in self.spots[usable]:
                if spot.is_free:
                    spot.is_free = False
                    self.tickets[plate] = (kind, spot, time)
                    return str(spot)
        return "full"

    def leave(self, plate, time):
        if plate not in self.tickets:
            return -1
        kind, spot, since = self.tickets.pop(plate)
        spot.is_free = True
        return RULES[kind][0] * max(1, -(-(time - since) // 60))

    def vacant(self, kind):
        return sum(spot.is_free for spot in self.spots[kind])

    def find(self, plate):
        return str(self.tickets[plate][1]) if plate in self.tickets else "none"
```

## Java
```java
enum VehicleKind {
    MOTORCYCLE(10), CAR(20), TRUCK(50);

    final int pricePerHour;

    VehicleKind(int pricePerHour) { this.pricePerHour = pricePerHour; }

    static VehicleKind of(String name) { return valueOf(name.toUpperCase()); }

    /** The kinds of spots that it may use, the best one first. */
    List<VehicleKind> spots() {
        return this == MOTORCYCLE ? List.of(MOTORCYCLE, CAR) : this == CAR ? List.of(CAR, TRUCK) : List.of(TRUCK);
    }
}

class Spot {
    final int floor, number;
    final VehicleKind kind;
    boolean isFree = true;

    Spot(int floor, VehicleKind kind, int number) {
        this.floor = floor;
        this.kind = kind;
        this.number = number;
    }

    @Override
    public String toString() { return floor + "-" + kind.name().toLowerCase() + "-" + number; }
}

record Ticket(VehicleKind kind, Spot spot, int since) {
    int price(int until) { return kind.pricePerHour * Math.max(1, (until - since + 59) / 60); }
}

class ParkingLot {
    /** From the lowest floor and number on. */
    private final Map<VehicleKind, List<Spot>> spots = new EnumMap<>(VehicleKind.class);
    private final Map<String, Ticket> tickets = new HashMap<>();

    public ParkingLot(int[] motorcycles, int[] cars, int[] trucks) {
        add(VehicleKind.MOTORCYCLE, motorcycles);
        add(VehicleKind.CAR, cars);
        add(VehicleKind.TRUCK, trucks);
    }

    private void add(VehicleKind kind, int[] counts) {
        List<Spot> added = new ArrayList<>();
        for (int floor = 0; floor < counts.length; floor++)
            for (int number = 1; number <= counts[floor]; number++) added.add(new Spot(floor, kind, number));
        spots.put(kind, added);
    }

    public String enter(String plate, String kind, int time) {
        if (tickets.containsKey(plate)) return "inside";
        VehicleKind vehicle = VehicleKind.of(kind);
        Optional<Spot> found = vehicle.spots().stream().flatMap(usable -> spots.get(usable).stream()).filter(spot -> spot.isFree).findFirst();
        if (found.isEmpty()) return "full";
        found.get().isFree = false;
        tickets.put(plate, new Ticket(vehicle, found.get(), time));
        return found.get().toString();
    }

    public int leave(String plate, int time) {
        Ticket ticket = tickets.remove(plate);
        if (ticket == null) return -1;
        ticket.spot().isFree = true;
        return ticket.price(time);
    }

    public int vacant(String kind) {
        return (int) spots.get(VehicleKind.of(kind)).stream().filter(spot -> spot.isFree).count();
    }

    public String find(String plate) {
        Ticket ticket = tickets.get(plate);
        return ticket == null ? "none" : ticket.spot().toString();
    }
}
```

## Tests
```js
return [[1, 2, 10], [2, 3, 40], [3, 4, 150], [3, 12, 600]].map(([floors, size, count]) => {
    let time = 0;
    const plate = () => `P${r.int(1, size * floors * 3)}`, kind = () => r.pick(['motorcycle', 'car', 'truck']);
    return [[r.ints(floors, 0, size), r.ints(floors, 0, size), r.ints(floors, 0, size)], callsOf(r, count, [
        [5, () => `enter ${plate()} ${kind()} ${time += r.pick([0, 1, 20, 60])}`], [3, () => `leave ${plate()} ${time += r.pick([0, 5, 60, 61])}`],
        [1, () => `vacant ${kind()}`], [1, () => `find ${plate()}`]
    ])];
});
```
=====
# Vending Machine
medium | State, Object-Oriented Programming
class VendingMachine(int[] coins)
stock(string item, int price, int count) void
insert(int coin) bool
balance() int
choose(string item) string[]
cancel() int[]

Write the software of a vending machine. It takes coins of 1, 2, 5, 10 and 20, and at the start it has `coins[0]` coins of 1, `coins[1]` coins of 2, and so on up to those of 20.

- `stock(item, price, count)`: adds `count` pieces of an item. Its price is the new one from now on.
- `insert(coin)`: takes a coin. Return `false` for a coin that the machine doesn't know, which falls through.
- `balance()`: how much money has been inserted and not used.
- `choose(item)`: tries to sell one piece. Return a list with one of these at the beginning:
  - `unknown` if this item was never there, and `empty` if no piece is left
  - `missing` and then how much money is missing
  - `no-change` if the machine can't give the change. The money stays inserted
  - `sold` and then the coins of the change, the largest first. After that, the balance is 0
- `cancel()`: gives back the coins that were inserted, in the same order.

For the change, the machine always takes the largest coin that it has and that isn't too much. The coins that were just inserted can be used, too. If it can't finish like this, it has no change, even if other coins would have worked.

## Sample
[[0, 1, 0, 1, 0]]
stock cola 15 2
insert 20
choose tea
choose cola
insert 3
insert 5
choose cola
balance
stock water 8 1
insert 2
insert 5
choose water
cancel
balance

## Sample
[[1, 1, 1, 1, 1]]
stock chips 12 1
insert 10
insert 5
choose chips
choose chips
insert 20
choose chips

## Checklist
- The coins in the machine are a class of their own, which knows how to give change
- Giving change is all or nothing: nothing is taken out before it is clear that it works
- What can be done in each state (no money, money inserted) is easy to see in the code
- The machine doesn't keep the balance twice, for example as a number and as a list of coins
- Prices and amounts are whole numbers and not floating-point ones
- Another way to pay, such as a card, could be added without changing how items are stored

## Design
Three things change for different reasons, so they are three classes: the shelf, the coins, and the machine that connects them.

```mermaid
classDiagram
    class VendingMachine {
        -List~int~ inserted
        +insert(coin) bool
        +choose(item) List
        +cancel() List
    }
    class CoinBox {
        -Map~int, int~ counts
        +add(coin)
        +change(amount) Optional~List~
    }
    class Shelf {
        +price
        +count
    }
    VendingMachine *-- CoinBox
    VendingMachine "1" *-- "*" Shelf
```

- **CoinBox** first plans the change with the counts as they are, and only takes the coins if the plan works out. So nothing has to be undone.
- **The State pattern** is the usual answer in interviews: `NoMoney`, `HasMoney` and `Dispensing`, each with the same methods. With only the balance as state, as here, that is more code than it is worth, and saying so is a good answer. With a motor, a display and card payments, it pays off.
- **Questions that often follow:** what happens if an item gets stuck, how an operator empties the machine, and why the greedy way can miss change that exists (coins of 5 and 2 for an amount of 6).

## Python
```python
KINDS = [20, 10, 5, 2, 1]


class CoinBox:
    def __init__(self, counts):
        self.counts = dict(zip(reversed(KINDS), counts))

    def change(self, amount):
        taken = []
        for coin in KINDS:
            count = min(amount // coin, self.counts[coin])
            taken += [coin] * count
            amount -= coin * count
        if amount:
            return None
        for coin in taken:
            self.counts[coin] -= 1
        return taken


class VendingMachine:
    def __init__(self, coins):
        self.box = CoinBox(coins)
        self.shelves = {}
        self.inserted = []

    def stock(self, item, price, count):
        self.shelves[item] = [price, self.shelves.get(item, [0, 0])[1] + count]

    def insert(self, coin):
        if coin not in KINDS:
            return False
        self.box.counts[coin] += 1
        self.inserted.append(coin)
        return True

    def balance(self):
        return sum(self.inserted)

    def choose(self, item):
        if item not in self.shelves:
            return ["unknown"]
        price, count = self.shelves[item]
        if count == 0:
            return ["empty"]
        if self.balance() < price:
            return ["missing", str(price - self.balance())]
        change = self.box.change(self.balance() - price)
        if change is None:
            return ["no-change"]
        self.shelves[item][1] -= 1
        self.inserted = []
        return ["sold"] + [str(coin) for coin in change]

    def cancel(self):
        coins, self.inserted = self.inserted, []
        for coin in coins:
            self.box.counts[coin] -= 1
        return coins
```

## Java
```java
class CoinBox {
    static final List<Integer> KINDS = List.of(20, 10, 5, 2, 1);
    private final Map<Integer, Integer> counts = new HashMap<>();

    CoinBox(int[] coins) {
        for (int i = 0; i < coins.length; i++) counts.put(KINDS.get(KINDS.size() - 1 - i), coins[i]);
    }

    void add(int coin) { counts.merge(coin, 1, Integer::sum); }
    void remove(int coin) { counts.merge(coin, -1, Integer::sum); }

    /** Takes the coins out, or nothing at all. */
    Optional<List<Integer>> change(int amount) {
        List<Integer> taken = new ArrayList<>();
        for (int coin : KINDS) {
            for (int left = counts.get(coin); left > 0 && coin <= amount; left--) {
                taken.add(coin);
                amount -= coin;
            }
        }
        if (amount > 0) return Optional.empty();
        taken.forEach(this::remove);
        return Optional.of(taken);
    }
}

class Shelf {
    int price, count;
}

class VendingMachine {
    private final CoinBox box;
    private final Map<String, Shelf> shelves = new HashMap<>();
    private List<Integer> inserted = new ArrayList<>();

    public VendingMachine(int[] coins) { box = new CoinBox(coins); }

    public void stock(String item, int price, int count) {
        Shelf shelf = shelves.computeIfAbsent(item, name -> new Shelf());
        shelf.price = price;
        shelf.count += count;
    }

    public boolean insert(int coin) {
        if (!CoinBox.KINDS.contains(coin)) return false;
        box.add(coin);
        inserted.add(coin);
        return true;
    }

    public int balance() { return inserted.stream().mapToInt(Integer::intValue).sum(); }

    public String[] choose(String item) {
        Shelf shelf = shelves.get(item);
        if (shelf == null) return new String[] {"unknown"};
        if (shelf.count == 0) return new String[] {"empty"};
        int missing = shelf.price - balance();
        if (missing > 0) return new String[] {"missing", String.valueOf(missing)};
        Optional<List<Integer>> change = box.change(-missing);
        if (change.isEmpty()) return new String[] {"no-change"};
        shelf.count--;
        inserted = new ArrayList<>();
        return Stream.concat(Stream.of("sold"), change.get().stream().map(String::valueOf)).toArray(String[]::new);
    }

    public int[] cancel() {
        int[] coins = inserted.stream().mapToInt(Integer::intValue).toArray();
        inserted.forEach(box::remove);
        inserted = new ArrayList<>();
        return coins;
    }
}
```

## Tests
```js
const items = ['cola', 'tea', 'nuts', 'gum'];
return [[0, 12], [1, 40], [2, 150], [1, 500]].map(([coins, count]) => [[r.ints(5, 0, coins)], [...items.slice(0, 3).map(item => `stock ${item} ${r.int(1, 30)} ${r.int(1, 9)}`), ...callsOf(r, count, [
    [6, () => `insert ${r.pick([1, 2, 5, 10, 20, 20, 50])}`], [4, () => `choose ${r.pick(items)}`], [1, () => 'balance'], [1, () => 'cancel'], [1, () => `stock ${r.pick(items)} ${r.int(1, 40)} ${r.int(0, 4)}`]
])]]);
```
=====
# Elevators of a Building
hard | Strategy, State, Simulation
class ElevatorSystem(int floors, int elevators)
call(int floor, string direction) int
press(int elevator, int floor) void
step() string[]

A building has the floors 0 to `floors - 1`, and elevators with the numbers 0 to `elevators - 1`, which all start on floor 0. Write their control.

- `call(floor, direction)`: somebody on a floor wants to go `up` or `down`. Return the number of the elevator that will come. It is the one with the lowest cost, and of several, the one with the lowest number.
- `press(elevator, floor)`: somebody inside presses a button.
- `step()`: every elevator does one thing. Return what each did: `up-3` or `down-3` if it went by one floor and is now on floor 3, `open-3` if it opened its doors there, and `idle-3` if it had nothing to do.

**What an elevator does in a step.** It has stops: floors that were pressed inside, and calls with a direction. If it has none, it is idle. If it has stops but no direction yet, it takes the direction to the stop that is the nearest, and `up` if that is on its own floor or if it is as far in both directions. Then:

1. If its floor was pressed, or called in the direction in which it goes, it opens its doors. Both of these are done then. A call from here in the other direction stays.
2. Otherwise, if any stop is further on in its direction, it goes there by one floor.
3. Otherwise, it turns around at once, and starts again with 1, still in the same step.

As soon as it has no stops left, it has no direction either.

**Cost.** For an elevator without a direction, or one that goes in the direction of the call and hasn't passed its floor (it may be on it), the cost is the distance in floors. For all others, it is the distance plus `floors`.

## Sample
[10, 2]
call 3 up
step
press 1 5
call 1 down
step
step
step
press 0 4
step
step
step
step
step

## Checklist
- Each elevator is an object that decides its next step itself. The system only passes calls on
- Which elevator comes is decided in one place, which could be replaced by another rule
- Stops inside and calls from floors are kept apart, because calls have a direction
- `up` and `down` don't need two copies of the same code
- The state of an elevator can't contradict itself, such as a direction without stops
- There are no special cases for the lowest and the highest floor

## Design
Two decisions are independent of each other, and interviewers want to see them apart: **which elevator** takes a call, and **where an elevator goes next**.

```mermaid
classDiagram
    class ElevatorSystem {
        +call(floor, direction) int
        +press(elevator, floor)
        +step() List
    }
    class Dispatcher {
        <<interface>>
        +choose(elevators, call) Elevator
    }
    class NearestFirst
    class Elevator {
        -int floor
        -Direction direction
        -Set~int~ pressed
        -Set~Call~ calls
        +step() String
    }
    class Direction {
        <<enumeration>>
        UP
        DOWN
    }
    ElevatorSystem --> Dispatcher
    Dispatcher <|.. NearestFirst
    ElevatorSystem "1" *-- "*" Elevator
    Elevator --> Direction
```

- **The elevator** goes on in its direction as long as there is something to do there, and only then turns around. This is called SCAN, or the elevator algorithm, and disks use it, too. Nobody waits forever.
- **The dispatcher** is a strategy. Offices need another one in the morning, when everyone comes in on the ground floor.
- **A direction is a number**, 1 or -1. So "further on" is the same comparison for both.
- **Questions that often follow:** a limit for the weight, an elevator that is out of order (give its calls to others), and elevators that only serve some floors.

## Python
```python
UP, DOWN = 1, -1


class Elevator:
    def __init__(self):
        self.floor, self.direction = 0, 0
        self.pressed, self.calls = set(), set()

    def stops(self):
        return self.pressed | {floor for floor, _ in self.calls}

    def cost(self, floor, direction, floors):
        distance = abs(floor - self.floor)
        comes = self.direction == 0 or (self.direction == direction and (floor - self.floor) * direction >= 0)
        return distance if comes else distance + floors

    def step(self):
        stops = self.stops()
        if not stops:
            return f"idle-{self.floor}"
        if self.direction == 0:
            nearest = min(stops, key=lambda floor: (abs(floor - self.floor), -floor))
            self.direction = UP if nearest >= self.floor else DOWN
        while True:
            if self.floor in self.pressed or (self.floor, self.direction) in self.calls:
                self.pressed.discard(self.floor)
                self.calls.discard((self.floor, self.direction))
                if not self.stops():
                    self.direction = 0
                return f"open-{self.floor}"
            if any((floor - self.floor) * self.direction > 0 for floor in stops):
                self.floor += self.direction
                return f"{'up' if self.direction == UP else 'down'}-{self.floor}"
            self.direction = -self.direction


class ElevatorSystem:
    def __init__(self, floors, elevators):
        self.floors = floors
        self.elevators = [Elevator() for _ in range(elevators)]

    def call(self, floor, direction):
        way = UP if direction == "up" else DOWN
        chosen = min(range(len(self.elevators)), key=lambda i: self.elevators[i].cost(floor, way, self.floors))
        self.elevators[chosen].calls.add((floor, way))
        return chosen

    def press(self, elevator, floor):
        self.elevators[elevator].pressed.add(floor)

    def step(self):
        return [elevator.step() for elevator in self.elevators]
```

## Java
```java
enum Direction {
    UP(1), DOWN(-1);

    final int sign;

    Direction(int sign) { this.sign = sign; }

    Direction opposite() { return this == UP ? DOWN : UP; }
    boolean isAhead(int from, int to) { return (to - from) * sign > 0; }
}

class Elevator {
    private int floor = 0;
    private Direction direction; // none without stops
    private final TreeSet<Integer> pressed = new TreeSet<>();
    private final Map<Direction, TreeSet<Integer>> calls = new EnumMap<>(Map.of(Direction.UP, new TreeSet<>(), Direction.DOWN, new TreeSet<>()));

    void press(int floor) { pressed.add(floor); }
    void call(int floor, Direction way) { calls.get(way).add(floor); }

    int distanceTo(int other) { return Math.abs(other - floor); }
    boolean comesBy(int other, Direction way) { return direction == null || (direction == way && (other == floor || way.isAhead(floor, other))); }

    private Stream<Integer> stops() { return Stream.of(pressed, calls.get(Direction.UP), calls.get(Direction.DOWN)).flatMap(Set::stream); }

    String step() {
        if (stops().findAny().isEmpty()) return "idle-" + floor;
        if (direction == null) {
            int nearest = stops().min(Comparator.comparing(this::distanceTo).thenComparing(Comparator.reverseOrder())).get();
            direction = nearest >= floor ? Direction.UP : Direction.DOWN;
        }
        while (true) {
            if (pressed.contains(floor) || calls.get(direction).contains(floor)) return open();
            if (stops().anyMatch(stop -> direction.isAhead(floor, stop))) {
                floor += direction.sign;
                return direction.name().toLowerCase() + "-" + floor;
            }
            direction = direction.opposite();
        }
    }

    private String open() {
        pressed.remove(floor);
        calls.get(direction).remove(floor);
        if (stops().findAny().isEmpty()) direction = null;
        return "open-" + floor;
    }
}

interface Dispatcher {
    Elevator choose(List<Elevator> elevators, int floor, Direction direction);
}

class ElevatorSystem {
    private final List<Elevator> elevators = new ArrayList<>();
    private final Dispatcher dispatcher;

    public ElevatorSystem(int floors, int elevators) {
        for (int i = 0; i < elevators; i++) this.elevators.add(new Elevator());
        dispatcher = (all, floor, way) -> Collections.min(all, Comparator.comparing(one -> one.distanceTo(floor) + (one.comesBy(floor, way) ? 0 : floors)));
    }

    public int call(int floor, String direction) {
        Direction way = Direction.valueOf(direction.toUpperCase());
        Elevator chosen = dispatcher.choose(elevators, floor, way);
        chosen.call(floor, way);
        return elevators.indexOf(chosen);
    }

    public void press(int elevator, int floor) { elevators.get(elevator).press(floor); }

    public String[] step() { return elevators.stream().map(Elevator::step).toArray(String[]::new); }
}
```

## Tests
```js
return [[4, 1, 40], [10, 2, 80], [20, 3, 300], [60, 6, 800]].map(([floors, elevators, count]) => [[floors, elevators], [...callsOf(r, count, [
    [2, () => {
        const floor = r.int(0, floors - 1);
        return `call ${floor} ${floor === 0 ? 'up' : floor === floors - 1 ? 'down' : r.pick(['up', 'down'])}`;
    }],
    [2, () => `press ${r.int(0, elevators - 1)} ${r.int(0, floors - 1)}`], [count > 200 ? 9 : 6, () => 'step']
]), ...r.many(floors, () => 'step')]]);
```
=====
# Cash Machine
medium | State, Chain of Responsibility
class CashMachine(int[] notes)
open(string card, int pin, int balance) void
insert(string card) string
enter(int pin) string
withdraw(int amount) string
balance() int
eject() bool

Write the software of a cash machine. At the start, it has `notes[0]` notes of 500, `notes[1]` of 200, `notes[2]` of 100 and `notes[3]` of 50.

- `open(card, pin, balance)`: opens an account. This is done by the bank and always possible. No card comes twice.
- `insert(card)`: return `busy` if there is a card in the machine, `unknown` or `blocked` if this card can't be used, which then isn't taken in, and otherwise `pin`.
- `enter(pin)`: return `no-card` without a card, and `ready` if the right number was entered already. Otherwise return `ok` if it is right, and `wrong` if not. With the third wrong number in a row, return `blocked`: the card is blocked forever, and comes out. Wrong numbers are counted for each card, also if it comes out between them. A right one sets the count back to 0.
- `withdraw(amount)`: return `no-card` or `no-pin` if that is still missing. Return `no-money` if the account has less than this, and `no-notes` if the machine can't pay it. Otherwise return the notes, such as `500x2+100x1`, the largest first.
- `balance()`: of the account, or `-1` if no right number was entered.
- `eject()`: gives the card back. Return whether there was one.

The machine takes as many notes of 500 as it can, then as many of 200 as it can, and so on. If something is left at the end, it can't pay the amount.

## Sample
[[1, 2, 0, 3]]
open ann 1234 2000
withdraw 100
insert ann
insert bob
withdraw 100
enter 1111
enter 1234
withdraw 850
withdraw 850
balance
eject
enter 1234

## Sample
[[5, 5, 5, 5]]
open bob 7777 300
insert bob
enter 1
eject
insert bob
enter 2
enter 3
insert bob
balance

## Checklist
- What a method does in each state (no card, card, right number) doesn't need the same chain of `if` in every method
- The account checks its own money and number. The machine doesn't reach into it
- Paying out is its own class, and changes nothing if it can't pay everything
- Money leaves the account only if the notes were found
- A new kind of note is one more value, and not one more branch
- The number is compared in one place only, next to where wrong ones are counted

## Design
Two patterns meet here. The machine has **states**, and the notes are a **chain**: each kind takes what it can, and passes the rest on.

```mermaid
stateDiagram-v2
    [*] --> Empty
    Empty --> WaitsForPin: insert
    WaitsForPin --> Ready: right number
    WaitsForPin --> WaitsForPin: wrong number
    WaitsForPin --> Empty: third wrong number
    WaitsForPin --> Empty: eject
    Ready --> Ready: withdraw
    Ready --> Empty: eject
```

```mermaid
classDiagram
    class CashMachine {
        -Account account
        -bool isReady
    }
    class Account {
        -int pin
        -int balance
        -int wrong
        +check(pin) bool
        +take(amount) bool
    }
    class NoteSlot {
        -int value
        -int count
        -NoteSlot next
        +pay(amount) Optional~List~
    }
    CashMachine --> Account
    CashMachine --> NoteSlot
    NoteSlot --> NoteSlot : next
```

- **NoteSlot** asks the next slot first, and only takes its own notes out if the rest works. So there is nothing to undo.
- **Account** counts wrong numbers, because the count belongs to the card and survives `eject`.
- **Questions that often follow:** what if the power fails between the account and the notes (write down what you are about to do first), and how to spare the last notes of 50.

## Python
```python
class Account:
    def __init__(self, pin, balance):
        self.pin, self.balance, self.wrong = pin, balance, 0

    def is_blocked(self):
        return self.wrong >= 3

    def check(self, pin):
        self.wrong = 0 if pin == self.pin else self.wrong + 1
        return self.wrong == 0


class CashMachine:
    def __init__(self, notes):
        self.notes = dict(zip((500, 200, 100, 50), notes))
        self.accounts = {}
        self.account, self.is_ready = None, False

    def open(self, card, pin, balance):
        self.accounts[card] = Account(pin, balance)

    def insert(self, card):
        if self.account:
            return "busy"
        account = self.accounts.get(card)
        if not account:
            return "unknown"
        if account.is_blocked():
            return "blocked"
        self.account = account
        return "pin"

    def enter(self, pin):
        if not self.account:
            return "no-card"
        if self.is_ready:
            return "ready"
        if self.account.check(pin):
            self.is_ready = True
            return "ok"
        if self.account.is_blocked():
            self.eject()
            return "blocked"
        return "wrong"

    def withdraw(self, amount):
        if not self.account:
            return "no-card"
        if not self.is_ready:
            return "no-pin"
        if amount > self.account.balance:
            return "no-money"
        plan, left = [], amount
        for value, count in self.notes.items():
            used = min(left // value, count)
            left -= used * value
            if used:
                plan.append((value, used))
        if left:
            return "no-notes"
        for value, used in plan:
            self.notes[value] -= used
        self.account.balance -= amount
        return "+".join(f"{value}x{used}" for value, used in plan)

    def balance(self):
        return self.account.balance if self.is_ready else -1

    def eject(self):
        had_card = self.account is not None
        self.account, self.is_ready = None, False
        return had_card
```

## Java
```java
class Account {
    private static final int MAX_WRONG = 3;
    private final int pin;
    private int balance, wrong = 0;

    Account(int pin, int balance) {
        this.pin = pin;
        this.balance = balance;
    }

    boolean check(int pin) {
        wrong = pin == this.pin ? 0 : wrong + 1;
        return wrong == 0;
    }

    boolean isBlocked() { return wrong >= MAX_WRONG; }
    int balance() { return balance; }
    void take(int amount) { balance -= amount; }
}

/** The notes of one value. It takes what it can, and the next slot has to pay the rest. */
class NoteSlot {
    private final int value;
    private final NoteSlot next;
    private int count;

    NoteSlot(int value, int count, NoteSlot next) {
        this.value = value;
        this.count = count;
        this.next = next;
    }

    /** Nothing is taken out if the amount can't be paid. */
    Optional<List<String>> pay(int amount) {
        int used = Math.min(amount / value, count);
        int left = amount - used * value;
        Optional<List<String>> rest = next != null ? next.pay(left) : left == 0 ? Optional.of(new LinkedList<>()) : Optional.empty();
        rest.ifPresent(notes -> {
            count -= used;
            if (used > 0) notes.add(0, value + "x" + used);
        });
        return rest;
    }
}

class CashMachine {
    private final NoteSlot slots;
    private final Map<String, Account> accounts = new HashMap<>();
    private Account account; // none without a card
    private boolean isReady = false;

    public CashMachine(int[] notes) {
        slots = new NoteSlot(500, notes[0], new NoteSlot(200, notes[1], new NoteSlot(100, notes[2], new NoteSlot(50, notes[3], null))));
    }

    public void open(String card, int pin, int balance) { accounts.put(card, new Account(pin, balance)); }

    public String insert(String card) {
        if (account != null) return "busy";
        Account found = accounts.get(card);
        if (found == null) return "unknown";
        if (found.isBlocked()) return "blocked";
        account = found;
        return "pin";
    }

    public String enter(int pin) {
        if (account == null) return "no-card";
        if (isReady) return "ready";
        isReady = account.check(pin);
        if (isReady) return "ok";
        if (!account.isBlocked()) return "wrong";
        eject();
        return "blocked";
    }

    public String withdraw(int amount) {
        if (account == null) return "no-card";
        if (!isReady) return "no-pin";
        if (amount > account.balance()) return "no-money";
        Optional<List<String>> notes = slots.pay(amount);
        if (notes.isEmpty()) return "no-notes";
        account.take(amount);
        return String.join("+", notes.get());
    }

    public int balance() { return isReady ? account.balance() : -1; }

    public boolean eject() {
        boolean hadCard = account != null;
        account = null;
        isReady = false;
        return hadCard;
    }
}
```

## Tests
```js
return [[2, 3, 25], [4, 10, 80], [12, 40, 300], [30, 200, 800]].map(([cards, notes, count]) => {
    const pin = i => 1000 + i;
    let card = 0;
    return [[r.ints(4, 0, notes)], [...r.many(cards, i => `open c${i} ${pin(i)} ${r.int(1, 200) * 50}`), ...callsOf(r, count, [
        [3, () => `insert c${card = r.int(0, cards)}`], [3, () => `enter ${r.chance(0.75) ? pin(card) : 999}`],
        [5, () => `withdraw ${r.int(1, r.pick([4, 20, 60])) * 50 + (r.chance(0.05) ? 20 : 0)}`], [1, () => 'balance'], [1, () => 'eject']
    ])]];
});
```
