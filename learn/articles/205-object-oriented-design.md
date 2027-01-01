# Objects Worth Having: OOP and SOLID
Computer science basics
Four words, five principles, and the one question behind all of them.
quiz: which-method-runs, is-it-or-has-it, the-square-and-the-rectangle, open-and-closed
---
The question behind all of it: **what will change, and how many places do I then have to touch?**

## Four words

- **Encapsulation:** an account has `withdraw()`, and nobody sets the balance from outside. So the rule "never below zero" is in one place.
- **Abstraction:** callers know *what* it does, not *how*. `storage.save(file)` can be a disk or the cloud.
- **Inheritance:** a class takes over what another one has. Use it seldom: whoever inherits depends on all details of the parent.
- **Polymorphism:** the same call, and each object does it in its own way. It replaces long chains of `if type == …`.

## Is it, or has it?

A car *is* a vehicle, and it *has* an engine. If you inherit only to reuse code, you probably want "has". Composition can be changed while the program runs, and tested in parts.

## SOLID with examples

| Principle | In plain words | You notice it's broken when |
|---|---|---|
| Single responsibility | One reason to change | The class for invoices also sends mails |
| Open and closed | New behavior through new code | Each new payment needs changes in five `switch` blocks |
| Liskov substitution | A child can stand in for its parent | `Square` breaks code that sets the width of a `Rectangle` |
| Interface segregation | Small interfaces | You write methods that only throw "not supported" |
| Dependency inversion | Depend on an interface, not on a detail | No test without a real database |

```mermaid
classDiagram
  class Checkout {
    +pay(amount)
  }
  class Payment {
    <<interface>>
    +charge(amount)
  }
  Checkout --> Payment
  Payment <|.. Card
  Payment <|.. Wallet
  Payment <|.. FakeForTests
```

`Checkout` doesn't know which one it gets. A new way to pay is a new class, and nothing else changes.

## Don't overdo it

An interface with just one implementation, for a change that never comes, is work without a gain. Write the simple thing first. When the second case arrives, you know where to split.
