# Expenses Between Friends
medium | Strategy, Greedy
class SharedExpenses()
add(string payer, int amount, string kind, string[] people, int[] values) bool
pay(string giver, string to, int amount) void
balance(string person) int
owes(string debtor, string to) int
settle() string[]

Friends pay for each other, and want to know who owes whom. All amounts are whole numbers.

- `add(payer, amount, kind, people, values)`: the payer paid something for these people, each of whom has a share. The payer can be one of them. No person is there twice. The kind says how the shares are made:
  - `equal`: everyone has the same share. `values` is empty.
  - `exact`: `values[i]` is the share of `people[i]`. Their sum has to be the amount.
  - `percent`: `values[i]` is the share in percent. Their sum has to be 100.

  Shares are rounded down. What is left is given to the first people of the list, 1 for each. Return `false`, and change nothing, if `values` has the wrong length or the wrong sum.
- `pay(giver, to, amount)`: one person gives money to another.
- `balance(person)`: how much the person gets from all others together. It is negative for somebody who owes more.
- `owes(debtor, to)`: how much one person owes another, after everything between these two is set off. It is `0` if it is the other way round.
- `settle()`: the payments after which everybody has a balance of 0, such as `bob>ann:20`. Always take the person who owes the most and the one who gets the most, and let the first pay as much as possible to the second. Of several with the same amount, take the name that comes first in the alphabet. This only makes a plan: nothing is paid.

## Sample
[]
add ann 100 equal [ann,bob,cat] []
balance ann
owes bob ann
add bob 50 exact [ann,cat] [20,30]
add cat 99 percent [ann,bob] [50,50]
add cat 99 percent [ann,bob] [50,40]
owes ann bob
owes bob ann
settle
pay bob cat 30
balance cat

## Checklist
- Each way to split is its own class or function with the same signature, and adding one changes no other
- It is checked that the values are right before anything is written down
- No money gets lost when shares are rounded
- Amounts are whole numbers, and not floating-point ones
- Balances between two people are stored once, and not in two places that can differ
- Planning the payments is apart from storing the expenses

## Design
```mermaid
classDiagram
    class SharedExpenses {
        -Ledger ledger
        +add(payer, amount, kind, people, values) bool
        +settle() List
    }
    class Split {
        <<interface>>
        +shares(amount, count, values) Optional~List~
    }
    class EqualSplit
    class ExactSplit
    class PercentSplit
    class Ledger {
        -Map debts
        +lend(from, to, amount)
        +balance(person) int
    }
    SharedExpenses --> Split : chooses by kind
    Split <|.. EqualSplit
    Split <|.. ExactSplit
    Split <|.. PercentSplit
    SharedExpenses *-- Ledger
```

- **The ways to split are strategies.** "By nights" or "by income" would be one more class, and `add` stays as it is.
- **The ledger knows nothing of expenses.** Paying somebody back is the same as an expense of which the other person has the whole share.
- **`settle` is greedy.** It needs at most one payment less than there are people. The smallest possible number of payments is a much harder problem (it is NP-hard), and saying so is part of a good answer.
- **Questions that often follow:** groups, several currencies, and a history that can be changed (then store the expenses, and calculate the balances from them).

## Python
```python
def equal(amount, count, values):
    return [amount // count] * count if not values else None


def exact(amount, count, values):
    return values if len(values) == count and sum(values) == amount else None


def percent(amount, count, values):
    return [amount * value // 100 for value in values] if len(values) == count and sum(values) == 100 else None


SPLITS = {"equal": equal, "exact": exact, "percent": percent}


class SharedExpenses:
    def __init__(self):
        self.debts = {}  # (from, to) with from < to in the alphabet; negative the other way round
        self.people = set()

    def lend(self, lender, borrower, amount):
        if lender == borrower:
            return
        self.people |= {lender, borrower}
        if borrower < lender:
            self.debts[borrower, lender] = self.debts.get((borrower, lender), 0) + amount
        else:
            self.debts[lender, borrower] = self.debts.get((lender, borrower), 0) - amount

    def add(self, payer, amount, kind, people, values):
        shares = SPLITS[kind](amount, len(people), values)
        if shares is None:
            return False
        left = amount - sum(shares)
        for i, person in enumerate(people):
            self.lend(payer, person, shares[i] + (i < left))
        return True

    def pay(self, giver, taker, amount):
        self.lend(giver, taker, amount)

    def balance(self, person):
        return sum(debt if to == person else -debt for (who, to), debt in self.debts.items() if person in (who, to))

    def owes(self, who, to):
        return max(0, self.debts.get((who, to), 0) if who < to else -self.debts.get((to, who), 0))

    def settle(self):
        balances = {person: self.balance(person) for person in self.people}
        payments = []
        while any(balances.values()):
            debtor = min(balances, key=lambda person: (balances[person], person))
            creditor = min(balances, key=lambda person: (-balances[person], person))
            amount = min(-balances[debtor], balances[creditor])
            balances[debtor] += amount
            balances[creditor] -= amount
            payments.append(f"{debtor}>{creditor}:{amount}")
        return payments
```

## Java
```java
interface Split {
    /** The shares, rounded down. Empty if the values are wrong. */
    Optional<int[]> shares(int amount, int count, int[] values);
}

class EqualSplit implements Split {
    public Optional<int[]> shares(int amount, int count, int[] values) {
        int[] shares = new int[count];
        Arrays.fill(shares, amount / count);
        return values.length == 0 ? Optional.of(shares) : Optional.empty();
    }
}

class ExactSplit implements Split {
    public Optional<int[]> shares(int amount, int count, int[] values) {
        return values.length == count && Arrays.stream(values).sum() == amount ? Optional.of(values) : Optional.empty();
    }
}

class PercentSplit implements Split {
    public Optional<int[]> shares(int amount, int count, int[] values) {
        if (values.length != count || Arrays.stream(values).sum() != 100) return Optional.empty();
        return Optional.of(Arrays.stream(values).map(value -> amount * value / 100).toArray());
    }
}

/** Who owes whom. */
class Ledger {
    /** What each person gets from each other one. Negative for what they owe. */
    private final Map<String, Map<String, Integer>> claims = new TreeMap<>();

    void lend(String from, String to, int amount) {
        if (from.equals(to)) return;
        write(from, to, amount);
        write(to, from, -amount);
    }

    private void write(String person, String other, int amount) {
        claims.computeIfAbsent(person, name -> new HashMap<>()).merge(other, amount, Integer::sum);
    }

    int between(String person, String other) { return claims.getOrDefault(person, Map.of()).getOrDefault(other, 0); }
    int balance(String person) { return claims.getOrDefault(person, Map.of()).values().stream().mapToInt(Integer::intValue).sum(); }

    /** By name. */
    TreeMap<String, Integer> balances() {
        TreeMap<String, Integer> all = new TreeMap<>();
        for (String person : claims.keySet()) all.put(person, balance(person));
        return all;
    }
}

class SharedExpenses {
    private static final Map<String, Split> SPLITS = Map.of("equal", new EqualSplit(), "exact", new ExactSplit(), "percent", new PercentSplit());
    private final Ledger ledger = new Ledger();

    public SharedExpenses() {}

    public boolean add(String payer, int amount, String kind, String[] people, int[] values) {
        Optional<int[]> shares = SPLITS.get(kind).shares(amount, people.length, values);
        if (shares.isEmpty()) return false;
        int left = amount - Arrays.stream(shares.get()).sum();
        for (int i = 0; i < people.length; i++) ledger.lend(payer, people[i], shares.get()[i] + (i < left ? 1 : 0));
        return true;
    }

    public void pay(String from, String to, int amount) { ledger.lend(from, to, amount); }
    public int balance(String person) { return ledger.balance(person); }
    public int owes(String from, String to) { return Math.max(0, ledger.between(to, from)); }

    public String[] settle() {
        TreeMap<String, Integer> balances = ledger.balances();
        List<String> payments = new ArrayList<>();
        while (balances.values().stream().anyMatch(balance -> balance != 0)) {
            // The first one of several with the same balance, and they are sorted by name
            String debtor = Collections.min(balances.entrySet(), Map.Entry.comparingByValue()).getKey();
            String creditor = Collections.min(balances.entrySet(), Map.Entry.<String, Integer>comparingByValue().reversed()).getKey();
            int amount = Math.min(-balances.get(debtor), balances.get(creditor));
            balances.merge(debtor, amount, Integer::sum);
            balances.merge(creditor, -amount, Integer::sum);
            payments.add(debtor + ">" + creditor + ":" + amount);
        }
        return payments.toArray(new String[0]);
    }
}
```

## Tests
```js
return [[3, 20], [5, 80], [12, 300], [40, 600]].map(([n, count]) => {
    const people = r.many(n, i => `p${i}`), who = () => r.pick(people);
    const expense = () => {
        const some = r.shuffle(people).slice(0, r.int(1, Math.min(n, 7))), kind = r.pick(['equal', 'exact', 'percent']);
        let amount = r.int(1, 5000), values = [];
        if(kind !== 'equal') {
            let left = kind === 'exact' ? amount : 100;
            values = some.map((_, i) => { const value = i === some.length - 1 ? left : r.int(0, left); left -= value; return value; });
            if(r.chance(0.15)) values[0]++;
        }
        return `add ${who()} ${amount} ${kind} [${some}] [${values}]`;
    };
    return [[], [...callsOf(r, count, [[6, expense], [2, () => `pay ${who()} ${who()} ${r.int(1, 900)}`], [3, () => `balance ${who()}`], [3, () => `owes ${who()} ${who()}`], [1, () => 'settle']]), 'settle']];
});
```
=====
# Shopping Cart With Coupons
medium | Decorator, Strategy
class CouponCart(string[] items, int[] prices)
offer(string code, string kind, string item, int value) void
add(string item, int count) bool
remove(string item, int count) bool
use(string code) bool
total() int
receipt() string[]

A shop sells `items[i]` for `prices[i]`. Write its cart.

- `offer(code, kind, item, value)`: the shop makes a coupon. No code comes twice. These kinds exist:
  - `bundle`: of every `value` pieces of the item, one is free.
  - `item`: the item is `value` percent cheaper.
  - `all`: everything is `value` percent cheaper. The item is `any`.
  - `minus`: everything together costs `value` less, but never less than 0. The item is `any`.
- `add(item, count)`: return `false` if the shop doesn't have the item.
- `remove(item, count)`: takes pieces out. Return `false`, and change nothing, if there are not so many in the cart.
- `use(code)`: the customer uses a coupon. Return `false` if there is no such code, or if it is used already. A coupon for an item that isn't in the cart can be used, and saves nothing for now.
- `total()`: what the cart costs now.
- `receipt()`: what each coupon saves, such as `TEA10:35`, in the order in which they are applied. Those that save nothing are there, too, with 0.

It doesn't matter in which order the customer uses the coupons. They are applied by kind, in the order of the list above, and within a kind in the order in which they were used. Each one sees the prices that the ones before it have left. `item` looks at what the pieces of this item cost at that time, and `all` and `minus` at the sum. What is saved is rounded down.

## Sample
[["tea", "mug"], [35, 120]]
offer THREE bundle tea 3
offer TEA10 item tea 10
offer SALE all any 20
offer GIFT minus any 50
add tea 4
add mug 1
add pen 1
total
use GIFT
use TEA10
use THREE
use SALE
use SALE
use NOPE
receipt
total
remove mug 2
remove mug 1
receipt
total

## Checklist
- Each kind of coupon is its own class with the same interface, and `total` doesn't ask for its kind
- The order of the kinds is written in one place
- The total is calculated from what is in the cart, and not kept as a number that every method changes
- Coupons don't change the cart. They get a price, and say what they save
- `total` and `receipt` use the same calculation
- A new kind of coupon needs one new class, and one line where the kinds are listed

## Design
```mermaid
classDiagram
    class CouponCart {
        -Map~String, int~ counts
        -List~Coupon~ used
        +total() int
        +receipt() List
    }
    class Coupon {
        <<interface>>
        +order() int
        +apply(bill) int
    }
    class Bundle
    class ItemPercent
    class AllPercent
    class Minus
    class Bill {
        -Map~String, int~ costs
        -int off
        +sum() int
    }
    CouponCart "1" o-- "*" Coupon
    CouponCart ..> Bill : makes for each calculation
    Coupon ..> Bill : lowers
    Coupon <|.. Bundle
    Coupon <|.. ItemPercent
    Coupon <|.. AllPercent
    Coupon <|.. Minus
```

- **A bill is made anew for each calculation.** Every coupon lowers it and says by how much. So nothing has to be undone when something is taken out of the cart.
- **Decorator** is the textbook answer: a cart, wrapped in a coupon, wrapped in another coupon, all with `total()`. A sorted list of coupons does the same, and the receipt is easier. Know both, and say why you chose one.
- **Questions that often follow:** coupons that can't be combined, that end at a date, or that are only for the first order. Give `Coupon` a method that says whether it can be used.

## Python
```python
class CouponCart:
    KINDS = ["bundle", "item", "all", "minus"]

    def __init__(self, items, prices):
        self.prices = dict(zip(items, prices))
        self.counts = {item: 0 for item in items}
        self.offers, self.used = {}, []

    def offer(self, code, kind, item, value):
        self.offers[code] = (self.KINDS.index(kind), item, value)

    def add(self, item, count):
        if item not in self.prices:
            return False
        self.counts[item] += count
        return True

    def remove(self, item, count):
        if self.counts.get(item, 0) < count:
            return False
        self.counts[item] -= count
        return True

    def use(self, code):
        if code not in self.offers or code in self.used:
            return False
        self.used.append(code)
        return True

    def calculate(self):
        costs = {item: count * self.prices[item] for item, count in self.counts.items()}
        total, lines = sum(costs.values()), []
        for code in sorted(self.used, key=lambda code: self.offers[code][0]):
            kind, item, value = self.offers[code]
            if kind == 0:
                saved = min(costs.get(item, 0), self.counts.get(item, 0) // value * self.prices.get(item, 0))
            elif kind == 1:
                saved = costs.get(item, 0) * value // 100
            else:
                saved = total * value // 100 if kind == 2 else min(total, value)
            if kind < 2 and item in costs:
                costs[item] -= saved
            total -= saved
            lines.append(f"{code}:{saved}")
        return total, lines

    def total(self):
        return self.calculate()[0]

    def receipt(self):
        return self.calculate()[1]
```

## Java
```java
/** What the cart costs while the coupons are applied, one after the other. */
class Bill {
    final Map<String, Integer> counts, prices, costs = new HashMap<>();
    private int off = 0;

    Bill(Map<String, Integer> counts, Map<String, Integer> prices) {
        this.counts = counts;
        this.prices = prices;
        counts.forEach((item, count) -> costs.put(item, count * prices.get(item)));
    }

    int sum() { return costs.values().stream().mapToInt(Integer::intValue).sum() - off; }

    int lower(String item, int by) {
        int saved = Math.min(by, costs.getOrDefault(item, 0));
        costs.computeIfPresent(item, (name, cost) -> cost - saved);
        return saved;
    }

    int lowerAll(int by) {
        int saved = Math.min(by, sum());
        off += saved;
        return saved;
    }
}

interface Coupon {
    /** Lowers the bill, and returns by how much. */
    int apply(Bill bill);
}

record Bundle(String item, int size) implements Coupon {
    public int apply(Bill bill) { return bill.lower(item, bill.counts.getOrDefault(item, 0) / size * bill.prices.getOrDefault(item, 0)); }
}

record ItemPercent(String item, int percent) implements Coupon {
    public int apply(Bill bill) { return bill.lower(item, bill.costs.getOrDefault(item, 0) * percent / 100); }
}

record AllPercent(int percent) implements Coupon {
    public int apply(Bill bill) { return bill.lowerAll(bill.sum() * percent / 100); }
}

record Minus(int value) implements Coupon {
    public int apply(Bill bill) { return bill.lowerAll(value); }
}

class CouponCart {
    /** In which order the kinds are applied. */
    private static final List<Class<? extends Coupon>> ORDER = List.of(Bundle.class, ItemPercent.class, AllPercent.class, Minus.class);
    private final Map<String, Integer> prices = new HashMap<>(), counts = new HashMap<>();
    private final Map<String, Coupon> offers = new HashMap<>();
    private final List<String> used = new ArrayList<>();

    public CouponCart(String[] items, int[] prices) {
        for (int i = 0; i < items.length; i++) this.prices.put(items[i], prices[i]);
    }

    public void offer(String code, String kind, String item, int value) {
        offers.put(code, switch (kind) {
            case "bundle" -> new Bundle(item, value);
            case "item" -> new ItemPercent(item, value);
            case "all" -> new AllPercent(value);
            default -> new Minus(value);
        });
    }

    public boolean add(String item, int count) {
        if (!prices.containsKey(item)) return false;
        counts.merge(item, count, Integer::sum);
        return true;
    }

    public boolean remove(String item, int count) {
        if (counts.getOrDefault(item, 0) < count) return false;
        counts.merge(item, -count, Integer::sum);
        return true;
    }

    public boolean use(String code) {
        if (!offers.containsKey(code) || used.contains(code)) return false;
        used.add(code);
        used.sort(Comparator.comparingInt(other -> ORDER.indexOf(offers.get(other).getClass()))); // keeps the order within a kind
        return true;
    }

    private int calculate(List<String> lines) {
        Bill bill = new Bill(counts, prices);
        for (String code : used) lines.add(code + ":" + offers.get(code).apply(bill));
        return bill.sum();
    }

    public int total() { return calculate(new ArrayList<>()); }

    public String[] receipt() {
        List<String> lines = new ArrayList<>();
        calculate(lines);
        return lines.toArray(new String[0]);
    }
}
```

## Tests
```js
return [[2, 4, 30], [4, 8, 80], [8, 20, 300], [20, 60, 700]].map(([n, codes, count]) => {
    const items = r.many(n, i => `i${i}`), item = () => r.chance(0.04) ? 'nothing' : r.pick(items);
    const offers = r.many(codes, i => {
        const kind = r.pick(['bundle', 'item', 'all', 'minus']);
        return `offer C${i} ${kind} ${['bundle', 'item'].includes(kind) ? r.pick(items) : 'any'} ${kind === 'bundle' ? r.int(2, 5) : kind === 'minus' ? r.int(1, 200) : r.int(1, 40)}`;
    });
    return [[items, r.ints(n, 1, 999)], [...offers, ...callsOf(r, count, [
        [5, () => `add ${item()} ${r.int(1, 9)}`], [4, () => `remove ${item()} ${r.int(1, 9)}`], [1, () => `use C${r.int(0, codes)}`], [3, () => 'total'], [2, () => 'receipt']
    ])]];
});
```
=====
# Auction House
hard | Observer, Object-Oriented Programming
class AuctionHouse(int step)
open(string item, string seller, int start, int until) bool
bid(string item, string bidder, int limit, int time) string
price(string item) int
winner(string item, int time) string
news(string person) string[]

People don't want to sit in front of an auction all day. So they say what they would pay at most, and the auction house bids for them, never more than needed.

- `open(item, seller, start, until)`: a new auction that ends at the time `until`. Return `false` if this item was there before.
- `bid(item, bidder, limit, time)`: return the first of these that is true:
  - `unknown` if there is no such item, and `over` if `time >= until`
  - `own` if the bidder is the seller
  - `low` if the limit isn't enough. The first bid has to be at least `start`. Later ones have to be at least the price plus `step`. Whoever leads can only raise their own limit
  - `leading` or `outbid`, for whether the bidder leads after this bid
- `price(item)`: the price now, `0` without bids, and `-1` for an unknown item.
- `winner(item, time)`: who got it, `running` if it isn't over, `nobody` if there were no bids, or `unknown`.
- `news(person)`: what happened to the person since the last call, the oldest first. `outbid:vase` is written down for the one who was leading and isn't any more, and `bid:vase` for the seller each time that somebody else takes the lead, also the first one.

**The price.** With the first bid, it is `start`. If the one who leads raises their limit, it stays. Otherwise, the higher limit leads, and of two that are the same, the one that was there first. The price is then the lower of the two limits plus `step`, but not more than the higher limit.

**The end.** A bid that is accepted, `outbid` or `leading`, less than 5 before the end moves the end to 5 after it. Times never go back.

## Sample
[10]
open vase sam 100 50
bid vase ann 90 1
bid vase ann 200 2
price vase
bid vase bob 150 3
price vase
bid vase bob 165 4
bid vase bob 205 48
price vase
winner vase 52
winner vase 53
news ann
news sam
news sam
bid vase ann 300 53

## Checklist
- An auction is a class that knows its price, its leader and its end
- The rule for the price is in one method, and not spread over all cases
- Who is told is apart from how a bid works, and a mail could be added without changing `bid`
- The limit of the one who leads is never shown to others
- All reasons against a bid are checked before anything changes
- There is no clock: whether an auction is over follows from the time that is given

## Design
```mermaid
classDiagram
    class AuctionHouse {
        +bid(item, bidder, limit, time) String
        +news(person) List
    }
    class Auction {
        -seller
        -leader
        -limit
        -price
        -until
        +bid(bidder, limit, time) Result
    }
    class AuctionListener {
        <<interface>>
        +onLeaderChanged(auction, before, now)
    }
    class NewsBoard {
        -Map~String, List~ messages
    }
    AuctionHouse "1" *-- "*" Auction
    Auction --> AuctionListener : tells
    AuctionListener <|.. NewsBoard
```

- **The auction tells its listeners that the leader changed**, and doesn't know what they do with it. That is the Observer pattern. Mails, a live page over WebSocket and statistics are other listeners.
- **Only the auction knows the limit.** A getter for it would be the kind of detail that an interviewer notices.
- **Questions that often follow:** two bids at the same moment (one at a time for each auction, for example with a queue for each item), and what happens when the winner doesn't pay.

## Python
```python
class Auction:
    def __init__(self, seller, start, until):
        self.seller, self.start, self.until = seller, start, until
        self.leader, self.limit, self.price = None, 0, 0


class AuctionHouse:
    def __init__(self, step):
        self.step = step
        self.auctions, self.messages = {}, {}

    def open(self, item, seller, start, until):
        if item in self.auctions:
            return False
        self.auctions[item] = Auction(seller, start, until)
        return True

    def bid(self, item, bidder, limit, time):
        auction = self.auctions.get(item)
        if not auction:
            return "unknown"
        if time >= auction.until:
            return "over"
        if bidder == auction.seller:
            return "own"
        if auction.leader is None:
            least = auction.start
        elif auction.leader == bidder:
            least = auction.limit + 1
        else:
            least = auction.price + self.step
        if limit < least:
            return "low"
        if auction.until - time < 5:
            auction.until = time + 5
        if auction.leader == bidder:
            auction.limit = limit
            return "leading"
        before, high = auction.leader, max(limit, auction.limit)
        auction.price = min(high, min(limit, auction.limit) + self.step) if before else auction.start
        if limit <= auction.limit:
            return "outbid"
        auction.leader, auction.limit = bidder, limit
        if before:
            self.messages.setdefault(before, []).append(f"outbid:{item}")
        self.messages.setdefault(auction.seller, []).append(f"bid:{item}")
        return "leading"

    def price(self, item):
        return self.auctions[item].price if item in self.auctions else -1

    def winner(self, item, time):
        auction = self.auctions.get(item)
        if not auction:
            return "unknown"
        return "running" if time < auction.until else auction.leader or "nobody"

    def news(self, person):
        return self.messages.pop(person, [])
```

## Java
```java
interface AuctionListener {
    /** Before is null for the first bid. */
    void onLeaderChanged(Auction auction, String before);
}

class Auction {
    private static final int LAST_MINUTES = 5;
    final String item, seller;
    private final int start, step;
    private final AuctionListener listener;
    private String leader;
    private int until, limit, price = 0;

    Auction(String item, String seller, int start, int until, int step, AuctionListener listener) {
        this.item = item;
        this.seller = seller;
        this.start = start;
        this.until = until;
        this.step = step;
        this.listener = listener;
    }

    boolean isOver(int time) { return time >= until; }
    int price() { return price; }
    String leader() { return leader; }

    private int least(String bidder) {
        if (leader == null) return start;
        return leader.equals(bidder) ? limit + 1 : price + step;
    }

    String bid(String bidder, int offered, int time) {
        if (isOver(time)) return "over";
        if (bidder.equals(seller)) return "own";
        if (offered < least(bidder)) return "low";
        if (until - time < LAST_MINUTES) until = time + LAST_MINUTES;
        if (bidder.equals(leader)) {
            limit = offered;
            return "leading";
        }
        if (leader != null && offered <= limit) {
            price = Math.min(limit, offered + step);
            return "outbid";
        }
        price = leader == null ? start : Math.min(offered, limit + step);
        String before = leader;
        leader = bidder;
        limit = offered;
        listener.onLeaderChanged(this, before);
        return "leading";
    }
}

class NewsBoard implements AuctionListener {
    private final Map<String, List<String>> messages = new HashMap<>();

    @Override
    public void onLeaderChanged(Auction auction, String before) {
        if (before != null) write(before, "outbid:" + auction.item);
        write(auction.seller, "bid:" + auction.item);
    }

    private void write(String person, String message) { messages.computeIfAbsent(person, name -> new ArrayList<>()).add(message); }

    List<String> take(String person) {
        List<String> taken = messages.remove(person);
        return taken == null ? List.of() : taken;
    }
}

class AuctionHouse {
    private final int step;
    private final Map<String, Auction> auctions = new HashMap<>();
    private final NewsBoard board = new NewsBoard();

    public AuctionHouse(int step) { this.step = step; }

    public boolean open(String item, String seller, int start, int until) {
        return auctions.putIfAbsent(item, new Auction(item, seller, start, until, step, board)) == null;
    }

    public String bid(String item, String bidder, int limit, int time) {
        Auction auction = auctions.get(item);
        return auction == null ? "unknown" : auction.bid(bidder, limit, time);
    }

    public int price(String item) { return auctions.containsKey(item) ? auctions.get(item).price() : -1; }

    public String winner(String item, int time) {
        Auction auction = auctions.get(item);
        if (auction == null) return "unknown";
        if (!auction.isOver(time)) return "running";
        return auction.leader() == null ? "nobody" : auction.leader();
    }

    public String[] news(String person) { return board.take(person).toArray(new String[0]); }
}
```

## Tests
```js
return [[2, 3, 40], [4, 5, 120], [12, 8, 400], [40, 20, 800]].map(([n, people, count]) => {
    let time = 0;
    const high = Array(n + 1).fill(50), who = () => `p${r.int(1, people)}`, index = () => r.int(0, n);
    return [[r.int(1, 20)], callsOf(r, count, [
        [3, () => { const i = r.int(0, n - 1); return `open i${i} ${who()} ${r.int(1, 100)} ${time + r.int(10, Math.ceil(count / 2))}`; }],
        [10, () => { const i = index(), limit = Math.max(1, high[i] + r.int(-25, 40)); high[i] = Math.max(high[i], limit); return `bid i${i} ${who()} ${limit} ${time += r.pick([0, 0, 1, 2])}`; }],
        [3, () => `price i${index()}`], [2, () => `winner i${index()} ${time}`], [2, () => `news ${who()}`]
    ])];
});
```
=====
# Order Book of an Exchange
hard | Heap (Priority Queue), Object-Oriented Programming
class ExchangeBook()
buy(string id, int price, int count) string[]
sell(string id, int price, int count) string[]
cancel(string id) int
best() int[]
depth(int price) int

People want to buy and sell shares of one company. Their orders wait in a book until somebody takes the other side.

- `buy(id, price, count)`: somebody wants to buy `count` shares, and to pay at most `price` for each. The order is matched with those who sell, as long as one of them wants at most this price: first the one with the lowest price, and of several, the one that came first. They trade as many shares as both can, at the price of the order that was waiting. What is left of the new order waits in the book. Return the trades in their order, such as `s1:100:5`: the other order, the price and the number of shares.
- `sell(id, price, count)`: the same for the other side. It is matched with those who buy for at least this price, the highest price first.
- `cancel(id)`: takes an order out. Return how many shares were still waiting, or `0` if it isn't there any more.
- `best()`: the highest price of those who buy and the lowest of those who sell, with `0` if there is none.
- `depth(price)`: how many shares wait at this price, no matter on which side.

No id comes twice.

## Sample
[]
sell s1 101 5
sell s2 100 3
sell s3 100 4
best
buy b1 100 5
buy b2 99 10
depth 100
buy b3 105 20
best
cancel b2
cancel s1
sell s4 90 50
best

## Checklist
- Buying and selling share their code. The only difference is how prices are compared
- The price first and then the time decides, and this is easy to find in the code
- Finding the best order doesn't need a walk through all orders
- Cancelling doesn't search the whole book
- Orders that are used up leave nothing behind, such as empty prices
- Matching is apart from printing the trades

## Design
```mermaid
classDiagram
    class ExchangeBook {
        -Map~String, Order~ orders
        +buy(id, price, count) List
        +sell(id, price, count) List
    }
    class Side {
        -SortedMap~int, Order[]~ levels
        +best() Optional~Order~
        +accepts(price) bool
        +add(order)
        +remove(order)
    }
    class Order {
        +id
        +price
        +count
    }
    ExchangeBook "1" *-- "2" Side
    Side "1" *-- "*" Order
```

- **Two sides, one class.** A side is a sorted map from a price to a queue of orders. The one of the buyers is sorted the other way round, and that is all that is different.
- **A level for each price** makes the best price, the first order there, and the depth cheap. A heap of all orders works as well, and then cancelled orders are skipped when they come to the top.
- **Questions that often follow:** orders without a price, orders that are filled completely or not at all, and how to be fast and safe: real exchanges let one thread do all the matching for a share, and write down every event first.

## Python
```python
import heapq


class ExchangeBook:
    def __init__(self):
        self.orders = {}  # id: [price, count]
        self.heaps = {1: [], -1: []}  # of (price for sorting, when, id); 1 for those who sell
        self.time = 0

    def first(self, side):
        heap = self.heaps[side]
        while heap and heap[0][2] not in self.orders:
            heapq.heappop(heap)
        return heap[0][2] if heap else None

    def trade(self, order, price, count, side):
        """Side is that of the new order."""
        trades = []
        while count:
            other = self.first(-side)
            if other is None or (self.orders[other][0] - price) * side < 0:
                break
            waiting = self.orders[other]
            part = min(count, waiting[1])
            trades.append(f"{other}:{waiting[0]}:{part}")
            count -= part
            waiting[1] -= part
            if not waiting[1]:
                del self.orders[other]
        if count:
            self.time += 1
            self.orders[order] = [price, count]
            heapq.heappush(self.heaps[side], (price * side, self.time, order))
        return trades

    def buy(self, order, price, count):
        return self.trade(order, price, count, -1)

    def sell(self, order, price, count):
        return self.trade(order, price, count, 1)

    def cancel(self, order):
        return self.orders.pop(order, [0, 0])[1]

    def best(self):
        return [self.orders[first][0] if first is not None else 0 for first in (self.first(-1), self.first(1))]

    def depth(self, price):
        return sum(count for other, count in self.orders.values() if other == price)
```

## Java
```java
class Order {
    final String id;
    final int price;
    final Side side;
    int count;

    Order(String id, int price, int count, Side side) {
        this.id = id;
        this.price = price;
        this.count = count;
        this.side = side;
    }
}

/** All orders that wait to buy, or all that wait to sell. */
class Side {
    /** The best price comes first, and there the oldest order. */
    private final TreeMap<Integer, LinkedHashMap<String, Order>> levels;

    Side(Comparator<Integer> bestFirst) { levels = new TreeMap<>(bestFirst); }

    void add(Order order) { levels.computeIfAbsent(order.price, price -> new LinkedHashMap<>()).put(order.id, order); }

    void remove(Order order) {
        Map<String, Order> level = levels.get(order.price);
        level.remove(order.id);
        if (level.isEmpty()) levels.remove(order.price);
    }

    int bestPrice() { return levels.isEmpty() ? 0 : levels.firstKey(); }

    /** The one that trades next with somebody who offers this price, if it is good enough. */
    Optional<Order> nextFor(int price) {
        if (levels.isEmpty() || levels.comparator().compare(levels.firstKey(), price) > 0) return Optional.empty();
        return Optional.of(levels.firstEntry().getValue().values().iterator().next());
    }

    int depth(int price) { return levels.getOrDefault(price, new LinkedHashMap<>()).values().stream().mapToInt(order -> order.count).sum(); }
}

class ExchangeBook {
    private final Side buyers = new Side(Comparator.reverseOrder()), sellers = new Side(Comparator.naturalOrder());
    private final Map<String, Order> orders = new HashMap<>();

    public ExchangeBook() {}

    public String[] buy(String id, int price, int count) { return trade(new Order(id, price, count, buyers), sellers); }
    public String[] sell(String id, int price, int count) { return trade(new Order(id, price, count, sellers), buyers); }

    private String[] trade(Order order, Side others) {
        List<String> trades = new ArrayList<>();
        Optional<Order> next;
        while (order.count > 0 && (next = others.nextFor(order.price)).isPresent()) {
            Order other = next.get();
            int count = Math.min(order.count, other.count);
            order.count -= count;
            other.count -= count;
            trades.add(other.id + ":" + other.price + ":" + count);
            if (other.count == 0) remove(other);
        }
        if (order.count > 0) {
            order.side.add(order);
            orders.put(order.id, order);
        }
        return trades.toArray(new String[0]);
    }

    private void remove(Order order) {
        order.side.remove(order);
        orders.remove(order.id);
    }

    public int cancel(String id) {
        Order order = orders.get(id);
        if (order == null) return 0;
        remove(order);
        return order.count;
    }

    public int[] best() { return new int[] {buyers.bestPrice(), sellers.bestPrice()}; }
    public int depth(int price) { return buyers.depth(price) + sellers.depth(price); }
}
```

## Tests
```js
return [[5, 30], [8, 150], [20, 600], [100, 900]].map(([spread, count]) => {
    let id = 0;
    const price = by => 200 + r.int(-spread, spread) + by;
    return [[], callsOf(r, count, [
        [5, () => `buy o${++id} ${price(-Math.ceil(spread / 3))} ${r.int(1, 30)}`], [5, () => `sell o${++id} ${price(Math.ceil(spread / 3))} ${r.int(1, 30)}`],
        [2, () => id > 0 ? `cancel o${r.int(Math.max(1, id - 30), id)}` : null], [2, () => 'best'], [2, () => `depth ${price(0)}`]
    ])];
});
```
