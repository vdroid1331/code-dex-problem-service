# Account of a Small Bank
easy | State, Object-Oriented Programming
class SmallAccount()
open() bool
close() bool
deposit(int amount) bool
withdraw(int amount) bool
balance() int

Write a bank account. At first, it isn't open.

- `open()`: return `false` if it is open already. Otherwise it is open now, with a balance of 0, also if there was money on it before it was closed.
- `close()`: return `false` if it isn't open.
- `deposit(amount)` and `withdraw(amount)`: return whether that was possible. The account has to be open, the amount above 0, and nobody can take more than there is. Otherwise nothing changes.
- `balance()`: what is on the account, or `-1` if it isn't open.

This problem and some of its tests are from [Exercism](https://github.com/exercism/problem-specifications/tree/main/exercises/bank-account) (MIT license).

## Sample
[]
deposit 10
open
deposit 100
withdraw 30
withdraw 71
balance
close
balance
open
balance

## Checklist
- The balance can only be changed by the methods, and not from outside
- Each method checks first, and changes something only after that
- That the account is open is said once, and isn't hidden in a special balance
- Amounts are whole numbers
- It is clear what has to be locked if two people use the account at the same time

## Design
```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: open
    Open --> Open: deposit, withdraw
    Open --> Closed: close
```

- **Two states, and every method asks for one of them.** With more states, such as frozen or in debt, give each one a class of its own: that is the State pattern.
- **Two people at the same time** are the real subject of this exercise. `withdraw` reads the balance, compares, and writes. If another one does the same in between, money appears or disappears. So all of this has to be one step: with a lock in a program, or `UPDATE ... SET balance = balance - 30 WHERE balance >= 30` in a database.

## Python
```python
class SmallAccount:
    def __init__(self):
        self.money = None  # closed

    def open(self):
        if self.money is not None:
            return False
        self.money = 0
        return True

    def close(self):
        was_open = self.money is not None
        self.money = None
        return was_open

    def deposit(self, amount):
        if self.money is None or amount <= 0:
            return False
        self.money += amount
        return True

    def withdraw(self, amount):
        if self.money is None or not 0 < amount <= self.money:
            return False
        self.money -= amount
        return True

    def balance(self):
        return -1 if self.money is None else self.money
```

## Java
```java
class SmallAccount {
    private boolean isOpen = false;
    private int balance = 0;

    public SmallAccount() {}

    // Only one thread at a time can be in any of these methods
    public synchronized boolean open() {
        if (isOpen) return false;
        isOpen = true;
        balance = 0;
        return true;
    }

    public synchronized boolean close() {
        boolean wasOpen = isOpen;
        isOpen = false;
        return wasOpen;
    }

    public synchronized boolean deposit(int amount) {
        if (!isOpen || amount <= 0) return false;
        balance += amount;
        return true;
    }

    public synchronized boolean withdraw(int amount) {
        if (!isOpen || amount <= 0 || amount > balance) return false;
        balance -= amount;
        return true;
    }

    public synchronized int balance() { return isOpen ? balance : -1; }
}
```

## Tests
```js
const given = exercism['bank-account'].filter(({ input }) => input.operations.every(({ operation }) => operation !== 'concurrent')).map(({ input, expected }) => {
    const calls = input.operations.map(({ operation, amount }) => amount === undefined ? operation : `${operation} ${amount}`);
    const last = expected?.error ? (calls.at(-1) === 'balance' ? -1 : false) : typeof expected === 'number' ? expected : undefined;
    return [[], calls, [...Array(calls.length - 1).fill(undefined), last]];
});
return [...given, ...[60, 500].map(count => [[], callsOf(r, count, [[1, () => 'open'], [1, () => r.chance(0.3) ? 'close' : null], [5, () => `deposit ${r.int(-5, 200)}`], [5, () => `withdraw ${r.int(-5, 200)}`], [3, () => 'balance']])])];
```
=====
# Stopwatch With Laps
medium | State, Object-Oriented Programming
class LapStopwatch()
start() bool
stop() bool
lap() bool
reset() bool
advance(string time) void
state() string
current() string
total() string
laps() string[]

Write a stopwatch. It is `ready` at first, `running` once it was started, and `stopped` after that. Times look like `01:23:45`, for hours, minutes and seconds.

- `start()`: it is running now. Return `false`, and change nothing, if it was running already.
- `stop()`: it is stopped now, and can be started again. This is only possible when it is running.
- `lap()`: ends the current lap, and begins the next one with 0. This is only possible when it is running.
- `reset()`: it is ready again, without any laps, and the current one is 0. This is only possible when it is stopped.
- `advance(time)`: so much time goes by. It only counts when the stopwatch is running.
- `state()`: one of the three words.
- `current()`: the time of the current lap.
- `total()`: the time of all laps, with the current one.
- `laps()`: the times of the laps that have ended, the oldest first.

This problem and some of its tests are from [Exercism](https://github.com/exercism/problem-specifications/tree/main/exercises/split-second-stopwatch) (MIT license).

## Sample
[]
lap
start
advance 00:01:30
lap
advance 00:00:45
stop
advance 01:00:00
current
total
laps
reset
state
total

## Checklist
- Each method is only possible in some states, and this can be read in one place
- Times are numbers inside, and only become text at the edge
- The total is calculated, and not kept as a second number
- There is no clock in the class: time comes from outside
- Nothing is stored that says the same as the state

## Design
```mermaid
stateDiagram-v2
    [*] --> ready
    ready --> running: start
    running --> stopped: stop
    stopped --> running: start
    running --> running: lap
    stopped --> ready: reset
```

- **The diagram is the design.** Each arrow is a method, and a method without an arrow from the current state returns `false`.
- **An enum or classes for the states?** With an enum, each method compares the state. With classes, such as `Running` with its own `lap()`, each state only has the methods that it can do. With three states and one line for each method, the enum is easier to read.

## Python
```python
class LapStopwatch:
    def __init__(self):
        self.now, self.seconds, self.ended = "ready", 0, []

    def change(self, before, after):
        if self.now not in before:
            return False
        self.now = after
        return True

    def text(self, seconds):
        return f"{seconds // 3600:02}:{seconds // 60 % 60:02}:{seconds % 60:02}"

    def start(self):
        return self.change(("ready", "stopped"), "running")

    def stop(self):
        return self.change(("running",), "stopped")

    def lap(self):
        if self.now != "running":
            return False
        self.ended.append(self.seconds)
        self.seconds = 0
        return True

    def reset(self):
        if not self.change(("stopped",), "ready"):
            return False
        self.seconds, self.ended = 0, []
        return True

    def advance(self, time):
        if self.now == "running":
            hours, minutes, seconds = map(int, time.split(":"))
            self.seconds += hours * 3600 + minutes * 60 + seconds

    def state(self):
        return self.now

    def current(self):
        return self.text(self.seconds)

    def total(self):
        return self.text(sum(self.ended) + self.seconds)

    def laps(self):
        return [self.text(seconds) for seconds in self.ended]
```

## Java
```java
/** In seconds. */
record Span(int seconds) {
    static Span of(String text) {
        int seconds = 0;
        for (String part : text.split(":")) seconds = seconds * 60 + Integer.parseInt(part);
        return new Span(seconds);
    }

    Span plus(Span other) { return new Span(seconds + other.seconds); }

    @Override
    public String toString() { return String.format("%02d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60); }
}

class LapStopwatch {
    private enum State { READY, RUNNING, STOPPED }

    private State state = State.READY;
    private Span current = new Span(0);
    private final List<Span> laps = new ArrayList<>();

    public LapStopwatch() {}

    /** Every change of the state goes through here. */
    private boolean change(Set<State> from, State to) {
        if (!from.contains(state)) return false;
        state = to;
        return true;
    }

    public boolean start() { return change(Set.of(State.READY, State.STOPPED), State.RUNNING); }
    public boolean stop() { return change(Set.of(State.RUNNING), State.STOPPED); }

    public boolean lap() {
        if (!change(Set.of(State.RUNNING), State.RUNNING)) return false;
        laps.add(current);
        current = new Span(0);
        return true;
    }

    public boolean reset() {
        if (!change(Set.of(State.STOPPED), State.READY)) return false;
        laps.clear();
        current = new Span(0);
        return true;
    }

    public void advance(String time) {
        if (state == State.RUNNING) current = current.plus(Span.of(time));
    }

    public String state() { return state.name().toLowerCase(); }
    public String current() { return current.toString(); }
    public String total() { return laps.stream().reduce(current, Span::plus).toString(); }
    public String[] laps() { return laps.stream().map(Span::toString).toArray(String[]::new); }
}
```

## Tests
```js
const NAMES = { currentLap: 'current', previousLaps: 'laps', advanceTime: 'advance' };
const given = exercism['split-second-stopwatch'].map(({ input }) => {
    const commands = input.commands.filter(({ command }) => command !== 'new');
    return [[], commands.map(({ command, by }) => [NAMES[command] ?? command, by].filter(Boolean).join(' ')), commands.map(({ expected }) => expected?.error ? false : expected)];
});
const time = () => [r.int(0, r.chance(0.1) ? 5 : 0), r.int(0, 59), r.int(0, 59)].map(part => String(part).padStart(2, '0')).join(':');
return [...given, ...[60, 400].map(count => [[], callsOf(r, count, [
    [2, () => 'start'], [1, () => 'stop'], [2, () => 'lap'], [1, () => r.chance(0.4) ? 'reset' : null], [4, () => `advance ${time()}`], [1, () => 'state'], [1, () => 'current'], [1, () => 'total'], [1, () => 'laps']
])])];
```
=====
# Ring Buffer That Overwrites
easy | Array, Queue
class RingBuffer(int capacity)
read() int
write(int value) bool
overwrite(int value) bool
clear() void

Write a buffer with a fixed size. It gives its values back in the order in which they came.

- `read()`: takes the oldest value out and returns it, or `-1` if the buffer is empty.
- `write(value)`: adds a value. Return `false`, and change nothing, if the buffer is full.
- `overwrite(value)`: adds a value, too. If the buffer is full, the oldest value is lost for it. Return whether one was lost.
- `clear()`: removes all values.

Values aren't negative. Each method but `clear` should take the same time, no matter how large the buffer is.

This problem and some of its tests are from [Exercism](https://github.com/exercism/problem-specifications/tree/main/exercises/circular-buffer) (MIT license).

## Sample
[3]
write 1
write 2
write 3
write 4
overwrite 5
read
read
overwrite 6
read
read
read

## Checklist
- The array is made once, and nothing is moved inside it
- Full and empty can't be mixed up, although the positions are the same in both cases
- `overwrite` uses what is already there, and doesn't repeat `write`
- The step to the next position, back to the beginning after the end, is written once
- Nobody outside can see the array

## Design
```mermaid
classDiagram
    class RingBuffer {
        -int[] values
        -int first
        -int count
        +read() int
        +write(value) bool
        +overwrite(value) bool
    }
```

- **`first` and `count`** say everything. The place for the next value is `(first + count) % capacity`. With two positions instead, for reading and writing, they are equal both when the buffer is full and when it is empty.
- **Where it is used:** sound and video, logs that only keep the last lines, and queues between two threads. With one thread that writes and one that reads, it even works without locks.

## Python
```python
class RingBuffer:
    def __init__(self, capacity):
        self.values, self.first, self.count = [0] * capacity, 0, 0

    def read(self):
        if not self.count:
            return -1
        value = self.values[self.first]
        self.first = (self.first + 1) % len(self.values)
        self.count -= 1
        return value

    def write(self, value):
        if self.count == len(self.values):
            return False
        self.values[(self.first + self.count) % len(self.values)] = value
        self.count += 1
        return True

    def overwrite(self, value):
        is_full = self.count == len(self.values)
        if is_full:
            self.read()
        self.write(value)
        return is_full

    def clear(self):
        self.count = 0
```

## Java
```java
class RingBuffer {
    private final int[] values;
    private int first = 0, count = 0;

    public RingBuffer(int capacity) { values = new int[capacity]; }

    private int position(int offset) { return (first + offset) % values.length; }

    public int read() {
        if (count == 0) return -1;
        int value = values[first];
        first = position(1);
        count--;
        return value;
    }

    public boolean write(int value) {
        if (count == values.length) return false;
        values[position(count++)] = value;
        return true;
    }

    public boolean overwrite(int value) {
        if (write(value)) return false;
        read();
        write(value);
        return true;
    }

    public void clear() { count = 0; }
}
```

## Tests
```js
const given = exercism['circular-buffer'].map(({ input: { capacity, operations } }) => [
    [capacity], operations.map(({ operation, item }) => item === undefined ? operation : `${operation} ${item}`),
    operations.map(({ operation, should_succeed, expected }) => operation === 'read' ? (should_succeed === false ? -1 : expected) : operation === 'write' ? should_succeed : undefined)
]);
return [...given, ...[[4, 60], [50, 800]].map(([capacity, count]) => [[capacity], callsOf(r, count, [[5, () => 'read'], [5, () => `write ${r.int(0, 999)}`], [2, () => `overwrite ${r.int(0, 999)}`], [1, () => r.chance(0.3) ? 'clear' : null]])])];
```
=====
# Roster of a School
easy | Sorting, Hash Table
class SchoolRoster()
add(string student, int grade) bool
grade(int grade) string[]
roster() string[]

Write who is in which grade of a school.

- `add(student, grade)`: return `false`, and change nothing, if this student is in any grade already. All names are different.
- `grade(grade)`: the students of a grade, sorted by the alphabet.
- `roster()`: all students, first those of the lowest grade, and within a grade sorted by the alphabet.

This problem and some of its tests are from [Exercism](https://github.com/exercism/problem-specifications/tree/main/exercises/grade-school) (MIT license).

## Sample
[]
add Zoe 2
add Jim 5
add Alex 2
add Jim 2
grade 2
grade 3
roster

## Checklist
- Whether a student is there is answered without going through all grades
- `roster` is made from the grades, and isn't a second list that has to be kept up to date
- The lists that are returned can't be used to change the school from outside
- Sorting is done by the data structure, or in one place
- An unknown grade is nothing special

## Design
```mermaid
classDiagram
    class SchoolRoster {
        -SortedMap~int, String[]~ grades
        -Set~String~ students
        +add(student, grade) bool
        +grade(grade) List
        +roster() List
    }
```

- **Choose structures that are sorted**, and nobody has to remember to sort. Or keep lists and sort when somebody asks, which is better if there are many more `add` than questions.
- **Return copies.** If `grade` returned its own set, anybody could add a student without `add`, and the check would be useless.

## Python
```python
class SchoolRoster:
    def __init__(self):
        self.grades = {}  # student: grade

    def add(self, student, grade):
        if student in self.grades:
            return False
        self.grades[student] = grade
        return True

    def grade(self, grade):
        return sorted(student for student, other in self.grades.items() if other == grade)

    def roster(self):
        return sorted(self.grades, key=lambda student: (self.grades[student], student))
```

## Java
```java
class SchoolRoster {
    private final TreeMap<Integer, TreeSet<String>> grades = new TreeMap<>();
    private final Set<String> students = new HashSet<>();

    public SchoolRoster() {}

    public boolean add(String student, int grade) {
        return students.add(student) && grades.computeIfAbsent(grade, number -> new TreeSet<>()).add(student);
    }

    public String[] grade(int grade) { return grades.getOrDefault(grade, new TreeSet<>()).toArray(new String[0]); }
    public String[] roster() { return grades.values().stream().flatMap(Set::stream).toArray(String[]::new); }
}
```

## Tests
```js
const given = exercism['grade-school'].filter(({ input }) => input.students.length > 0).map(({ property, input: { students, desiredGrade }, expected }) => {
    const adds = students.map(([name, grade]) => `add ${name} ${grade}`);
    return property === 'add' ? [[], adds, expected] : [[], [...adds, property === 'grade' ? `grade ${desiredGrade}` : 'roster'], [...adds.map(() => undefined), expected]];
});
return [...given, ...[[3, 60], [12, 500]].map(([grades, count]) => [[], callsOf(r, count, [[8, () => `add ${r.pick('ABCDEFG')}${r.text(2, 'aeiou')} ${r.int(1, grades)}`], [2, () => `grade ${r.int(1, grades + 1)}`], [1, () => 'roster']])])];
```
=====
# Scorer for Bowling
medium | State, Simulation
class BowlingScorer()
roll(int pins) bool
score() int

Count the points of a game of bowling for one player. It has 10 frames, and in each of them, 10 pins stand at the beginning. The player has up to two balls to knock them down.

- If some are left after two balls, the frame counts the pins that were knocked down.
- A **spare** is when the second ball knocks down the last ones. It counts 10, and also the pins of the next ball.
- A **strike** is when the first ball knocks down all of them. The frame is over, and counts 10, and also the pins of the next two balls.
- After a spare in the last frame, there is one more ball, and after a strike, there are two. They only count for the last frame. All 10 pins stand again for the first one, and for the second one after another strike.

Write these two methods:

- `roll(pins)`: a ball that knocks down so many pins. Return `false`, and count nothing, if that is impossible: below 0, above what still stands, or after the end of the game.
- `score()`: the points of the whole game, or `-1` if it isn't over.

This problem and some of its tests are from [Exercism](https://github.com/exercism/problem-specifications/tree/main/exercises/bowling) (MIT license).

## Sample
[]
roll 10
roll 5
roll 5
roll 9
roll 0
roll 11
roll 3
roll 8
score
roll 7
roll 10
roll 10
roll 10
roll 0
roll 0
roll 1
roll 2
roll 10
roll 10
roll 4
score
roll 1

## Checklist
- What is allowed and what it counts are two different things in the code
- Strikes and spares are found in one place
- The last frame doesn't need the whole rules again
- How many pins stand is known, and not guessed from the last balls
- The points of a frame could be shown during the game without large changes

## Design
```mermaid
classDiagram
    class BowlingScorer {
        -List~int~ rolls
        +roll(pins) bool
        +score() int
    }
    class Frame {
        -int start
        +isComplete() bool
        +points() int
        +size() int
    }
    BowlingScorer ..> Frame : looks at its rolls
```

- **Keep the balls, and calculate the rest.** A frame is a place in the list of balls. A strike takes one ball and looks at three, a spare takes two and looks at three, and anything else takes two and looks at two. With this, the last frame is no special case for the points.
- **What is allowed** only needs the pins that stand, and which frame it is.

## Python
```python
class BowlingScorer:
    def __init__(self):
        self.rolls = []
        self.frame, self.standing, self.is_first = 1, 10, True
        self.extra = None  # how many balls are left after the last frame

    def is_over(self):
        return self.extra == 0

    def roll(self, pins):
        if self.is_over() or not 0 <= pins <= self.standing:
            return False
        self.rolls.append(pins)
        self.standing -= pins
        if self.extra is not None:
            self.extra -= 1
            self.standing = self.standing or 10
            return True
        if self.is_first and self.standing:
            self.is_first = False
            return True
        if self.frame == 10:
            self.extra = 0 if self.standing else 2 if self.is_first else 1
        self.frame, self.standing, self.is_first = self.frame + 1, 10, True
        return True

    def score(self):
        if not self.is_over():
            return -1
        total, at = 0, 0
        for _ in range(10):
            is_strike = self.rolls[at] == 10
            is_spare = not is_strike and sum(self.rolls[at:at + 2]) == 10
            total += sum(self.rolls[at:at + (3 if is_strike or is_spare else 2)])
            at += 1 if is_strike else 2
        return total
```

## Java
```java
/** One of the ten, from its first ball on. It sees all balls, also those that come later. */
record Frame(List<Integer> rolls, int start) {
    static final int PINS = 10;

    private int sum(int count) { return rolls.subList(start, Math.min(rolls.size(), start + count)).stream().mapToInt(Integer::intValue).sum(); }
    private boolean isStrike() { return sum(1) == PINS; }

    /** How many balls are its own. */
    int size() { return isStrike() ? 1 : 2; }
    /** How many balls count for it. */
    int counted() { return sum(size()) == PINS ? 3 : 2; }
    boolean isComplete() { return rolls.size() >= start + counted(); }
    int points() { return sum(counted()); }
}

class BowlingScorer {
    private static final int FRAMES = 10;
    private final List<Integer> rolls = new ArrayList<>();

    public BowlingScorer() {}

    private List<Frame> frames() {
        List<Frame> frames = new ArrayList<>();
        for (int i = 0, start = 0; i < FRAMES && start < rolls.size(); i++) {
            frames.add(new Frame(rolls, start));
            start += frames.get(i).size();
        }
        return frames;
    }

    private boolean isOver() {
        List<Frame> frames = frames();
        return frames.size() == FRAMES && frames.get(FRAMES - 1).isComplete();
    }

    /** The pins are set up again after each frame, and after all of them were knocked down. */
    private int standing() {
        List<Frame> frames = frames();
        if (frames.isEmpty()) return Frame.PINS;
        Frame last = frames.get(frames.size() - 1);
        int from = last.start();
        if (rolls.size() >= from + last.size()) {
            if (frames.size() < FRAMES) return Frame.PINS;
            from += last.size();
        }
        int down = rolls.subList(from, rolls.size()).stream().mapToInt(Integer::intValue).sum();
        return Frame.PINS - down % Frame.PINS;
    }

    public boolean roll(int pins) {
        if (isOver() || pins < 0 || pins > standing()) return false;
        rolls.add(pins);
        return true;
    }

    public int score() { return isOver() ? frames().stream().mapToInt(Frame::points).sum() : -1; }
}
```

## Tests
```js
const given = exercism.bowling.map(({ property, input, expected }) => [
    [], [...input.previousRolls.map(pins => `roll ${pins}`), property === 'roll' ? `roll ${input.roll}` : 'score'],
    [...input.previousRolls.map(() => true), expected?.error ? (property === 'roll' ? false : -1) : expected]
]);
return [...given, ...r.many(8, i => [[], [...callsOf(r, 30, [[9, () => `roll ${r.chance(i / 10) ? 10 : r.int(0, 7)}`], [1, () => 'score']]), 'score']])];
```
=====
# Robot on a Grid
easy | Simulation, Command
class GridRobot(int x, int y, string direction)
run(string orders) int
place() int[]
direction() string
back(int count) int

A robot stands on an endless grid at the point `x`, `y`, and looks `north`, `east`, `south` or `west`. To the north, `y` gets larger, and to the east, `x` does.

- `run(orders)`: does one order after the other. `L` turns the robot to the left and `R` to the right, both on the spot, and `A` moves it ahead by one. Return how many orders it has done in its life, without those that were taken back.
- `back(count)`: takes up to `count` of the last orders back, so that the robot is where it was before them, and looks the same way. Return how many were taken back.
- `place()`: where it is, as `[x,y]`.
- `direction()`: where it looks.

This problem and some of its tests are from [Exercism](https://github.com/exercism/problem-specifications/tree/main/exercises/robot-simulator) (MIT license). `back` is new.

## Sample
[7, 3, "north"]
run RAALAL
place
direction
back 2
place
direction
back 10
place

## Checklist
- Directions are data: turning is a step in a list, and moving adds two numbers
- Each order knows what it does and how it is taken back
- Another order, such as turning around, would be one more line or class
- `back` stores orders, and not all places where the robot has been
- There are no four cases for north, east, south and west

## Design
```mermaid
classDiagram
    class GridRobot {
        -Robot robot
        -Stack~Order~ done
        +run(orders) int
        +back(count) int
    }
    class Order {
        <<interface>>
        +apply(robot)
        +revert(robot)
    }
    class Left
    class Right
    class Ahead
    GridRobot "1" o-- "*" Order
    Order <|.. Left
    Order <|.. Right
    Order <|.. Ahead
```

- **Command:** an order is an object that can be stored, done and taken back. Here, the opposite of `L` is `R`, and the opposite of `A` is a step backwards.
- **The four directions in a list**, clockwise. To the right is the next one, and to the left the one before, modulo 4.

## Python
```python
NAMES = ["north", "east", "south", "west"]
STEPS = [(0, 1), (1, 0), (0, -1), (-1, 0)]


class GridRobot:
    def __init__(self, x, y, direction):
        self.x, self.y, self.facing = x, y, NAMES.index(direction)
        self.done = []

    def obey(self, order, sign):
        if order == "A":
            dx, dy = STEPS[self.facing]
            self.x, self.y = self.x + sign * dx, self.y + sign * dy
        else:
            self.facing = (self.facing + (sign if order == "R" else -sign)) % 4

    def run(self, orders):
        for order in orders:
            self.obey(order, 1)
            self.done.append(order)
        return len(self.done)

    def back(self, count):
        count = min(count, len(self.done))
        for _ in range(count):
            self.obey(self.done.pop(), -1)
        return count

    def place(self):
        return [self.x, self.y]

    def direction(self):
        return NAMES[self.facing]
```

## Java
```java
enum Direction {
    NORTH(0, 1), EAST(1, 0), SOUTH(0, -1), WEST(-1, 0);

    final int dx, dy;

    Direction(int dx, int dy) {
        this.dx = dx;
        this.dy = dy;
    }

    Direction turn(int quarters) { return values()[Math.floorMod(ordinal() + quarters, 4)]; }
}

class Robot {
    int x, y;
    Direction direction;

    void turn(int quarters) { direction = direction.turn(quarters); }

    void move(int steps) {
        x += direction.dx * steps;
        y += direction.dy * steps;
    }
}

enum Order {
    L { void apply(Robot robot) { robot.turn(-1); } void revert(Robot robot) { robot.turn(1); } },
    R { void apply(Robot robot) { robot.turn(1); } void revert(Robot robot) { robot.turn(-1); } },
    A { void apply(Robot robot) { robot.move(1); } void revert(Robot robot) { robot.move(-1); } };

    abstract void apply(Robot robot);
    abstract void revert(Robot robot);
}

class GridRobot {
    private final Robot robot = new Robot();
    private final Deque<Order> done = new ArrayDeque<>();

    public GridRobot(int x, int y, String direction) {
        robot.x = x;
        robot.y = y;
        robot.direction = Direction.valueOf(direction.toUpperCase());
    }

    public int run(String orders) {
        for (String name : orders.split("")) {
            Order order = Order.valueOf(name);
            order.apply(robot);
            done.push(order);
        }
        return done.size();
    }

    public int back(int count) {
        int taken = 0;
        for (; taken < count && !done.isEmpty(); taken++) done.pop().revert(robot);
        return taken;
    }

    public int[] place() { return new int[] {robot.x, robot.y}; }
    public String direction() { return robot.direction.name().toLowerCase(); }
}
```

## Tests
```js
const given = exercism['robot-simulator'].map(({ input: { position: { x, y }, direction, instructions }, expected }) => {
    const calls = [...(instructions ? [`run ${instructions}`] : []), 'place', 'direction'];
    return [[x, y, direction], calls, [...(instructions ? [instructions.length] : []), [expected.position.x, expected.position.y], expected.direction]];
});
return [...given, ...[60, 400].map(count => [[r.int(-9, 9), r.int(-9, 9), r.pick(['north', 'east', 'south', 'west'])], callsOf(r, count, [[5, () => `run ${r.text(r.int(1, 12), 'LRAAA')}`], [2, () => `back ${r.int(0, 20)}`], [2, () => 'place'], [2, () => 'direction']])])];
```
