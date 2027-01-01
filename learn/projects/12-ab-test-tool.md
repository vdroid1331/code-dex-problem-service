# A Calculator for A/B Tests
track: Data analysis
level: medium
hours: 20
skills: statistics, Python, simulation
How many users do we need, and is the difference real? A small tool, and a proof that it's right.
---
There are many such calculators. Yours differs in one thing: you show with simulations that its answers hold, and what goes wrong if people look too early.

**Not part of it:** a system that assigns users to groups.

**In an interview, you can talk about** what a p-value doesn't say, and why looking each day makes it worthless.
## size: How many?
read: metrics-and-experiments
- [ ] From the rate today and the smallest difference that matters, it computes the number of users
- [ ] It says in days how long that takes with your traffic
- [ ] The result agrees with a known library
## result: Is it real?
read: is-the-model-any-good
solve: which-button-sells-more
- [ ] It gives the difference with its interval, and not only "yes" or "no"
- [ ] It works for rates and for amounts such as the revenue for each user
- [ ] It warns if the groups aren't as large as planned
> hint: If 50 to 50 was planned and 52 to 48 came, something is broken with many users, and the result is worthless.
## prove: Prove it
- [ ] 10,000 simulated tests without a difference are "significant" in about 5 percent
- [ ] With a real difference, it's found as often as you promised
- [ ] A chart shows how the share of wrong alarms grows if somebody looks each day
## use: For others
read: tests-you-can-trust
- [ ] Somebody without statistics can use it, and reads a sentence and not just a number
- [ ] One example with real or invented data goes through all steps
- [ ] The README names three things that the tool doesn't check
