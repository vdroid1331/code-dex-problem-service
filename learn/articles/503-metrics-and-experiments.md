# Metrics and A/B Tests
Data
How to choose a number that means something, and how not to fool yourself with a test.
quiz: yes-but-of-what, what-a-p-value-says, looking-every-morning, more-visitors-than-planned-in-one-group
---
## A good number

"We have 2 million users!" How many came back this week? A good number changes a decision. Ask of each: *what would we do if it fell by 10 percent?* If the answer is "nothing", leave it out.

Take it apart to find the cause:

```mermaid
flowchart TD
  R[Revenue] --> V[Visitors] & C[Share who buy] & A[Amount per order]
  C --> C1[see the product] & C2[put it into the cart] & C3[pay]
```

If revenue fell, one of these fell. Then cut further: which country, which device, since when?

**Every number can be cheated.** "Time in the app" grows if nobody finds the exit. So put a second one next to it that would notice, such as complaints or returning users.

## An A/B test in six lines

1. Say **before** it: this change lifts that number, by at least this much.
2. Compute how many users you need. Smaller effects need many more: half the effect takes four times as many.
3. Divide users by chance, and keep everyone in the same group.
4. Wait until you have that many, and for full weeks.
5. Check that the groups are as large as planned. If not, something is broken, and the result is worthless.
6. Look at the effect **and its interval**, not only at "significant".

## What p = 0.03 says

*If there were no difference at all*, a result this far away or further would happen in 3 percent of such tests. It doesn't say that the change works with a probability of 97 percent.

## Four ways to fool yourself

- **Look each morning and stop when it's green.** Chance goes up and down, and some day it's above the line. With daily looks, you get a false alarm far more often than in 5 percent.
- **Look at twenty numbers.** One of them is "significant" by chance.
- **Compare those who used it with those who didn't.** People who use new things are different anyway.
- **Forget that the new is interesting.** Many effects are gone after two weeks.

## Better in each group, worse in all

It is possible that version B wins on phones and on computers, and still loses overall. It happens if B had more phones, and phones buy less. This is *Simpson's paradox*. If the groups were divided by chance, it goes away. If they weren't, compare within the groups.
