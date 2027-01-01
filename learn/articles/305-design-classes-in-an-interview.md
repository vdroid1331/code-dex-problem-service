# Design Classes in an Interview
System design
A parking lot in 40 minutes: how to get from nouns to classes that survive a new wish.
quiz: a-reason-to-change, who-makes-the-database, everybody-is-told
---
Low-level design asks: can you build something that others can change? The parking lot, the elevator and the vending machine are only the story.

## 1. Narrow it down

"Several floors? Motorbikes, too? Who computes the price? Do we need to care about several gates at once?" Write down five sentences, and have them confirmed.

## 2. Nouns become classes, verbs become methods

A **vehicle** parks in a **spot** and gets a **ticket**. On the way out, a **price** is computed.

Ask for each: *what does it know, and what does it decide?* A class without decisions is only data, and that is fine. A class that decides everything (`ParkingManager`) is a warning.

```mermaid
classDiagram
  class ParkingLot {
    +enter(vehicle) Ticket
    +leave(ticket) Money
  }
  class Spot {
    +fits(vehicle) bool
  }
  class PriceRule {
    <<interface>>
    +price(ticket) Money
  }
  ParkingLot --> Spot
  ParkingLot --> PriceRule
  PriceRule <|.. ByTheHour
  PriceRule <|.. WeekendFlat
```

## 3. What will change?

Prices change, for sure. So they go behind an interface: that is the **Strategy** pattern. Patterns are answers to "what changes here?", so don't name one before you have the question:

| What changes | Pattern |
|---|---|
| The way something is computed | Strategy |
| Behavior depends on a state | State |
| Others want to know when something happens | Observer |
| Which class is made | Factory |
| Something foreign doesn't fit | Adapter |
| Extras that can be combined | Decorator |

## 4. Write the core

Not everything. `enter` and `leave`, complete and working, are better than ten empty classes. Use good names and small methods, and decide what happens when the lot is full.

## 5. What about two gates?

Both see the last free spot. Finding and taking it has to be **one step**, with a lock or an atomic operation. Say this before you are asked.

## 6. The new wish

"Now there are spots for charging." If you add one class and change one line, your design was good. If you touch five files, say what you would do differently. That is a good answer, too.
