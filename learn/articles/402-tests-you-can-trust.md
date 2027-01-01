# Tests You Can Trust
Software engineering
What to test, what to replace, and why a test that sometimes fails is worse than none.
quiz: few-at-the-top, the-values-at-the-edge, what-to-replace, green-today-red-tomorrow
---
A test has one purpose: **you can change something, and know within minutes that the rest still works.** If a test doesn't help with that, it only costs time.

## How many of which

```mermaid
flowchart TD
  E["Few: through the whole system, like a user"] --> I["Some: several parts with a real database"]
  I --> U["Many: one unit, in milliseconds"]
```

The higher, the closer to real life, and the slower and more fragile. Test rules and edge cases at the bottom, and the most important ways of a user at the top: sign up, pay, search.

## A good test

```python
def test_a_third_wrong_password_locks_the_account():
    account = Account(password="secret")
    for _ in range(3):
        account.log_in("wrong")
    assert account.is_locked
    assert not account.log_in("secret")
```

The name is a sentence about the behavior. It prepares, does, and checks. It says nothing about *how* the account counts, so you can rewrite that and the test stays.

## Which values?

Mistakes live at the edges. For "18 to 65": 17, 18, 65, 66. Also zero, empty, one, very large, and what doesn't belong there at all. A value in the middle proves little.

## What to replace

Replace what is slow, costs money or depends on chance: foreign services, the clock, random numbers. Don't replace your own classes one by one. Otherwise you only test whether your stand-ins do what you told them.

## Flaky tests

Green, red, green, and nothing was changed. Usual causes: `sleep` instead of waiting for something, tests that share data, the time of day, an order that isn't guaranteed. Repair it or remove it the same day. If people get used to "just run it again", they will also do that on the day when it's a real error.

## Coverage

It tells you what was **never run**. It doesn't tell you whether anything was checked. Use it to find holes, not as a goal.

## First the test, then the fix

When a bug is reported, write a test that fails because of it. Then repair it. Now you know that you understood it, and that it won't come back.
