# A Connector Between Two Systems
track: Forward deployed
level: medium
hours: 25
skills: APIs, webhooks, data matching, operations
Keep the customers of two systems the same, although neither was made for it.
---
A company has a shop and a program for its sales team. Both know the customers, and they don't agree. You build what is in between. Take two free trial systems with an API, or write two small ones yourself: one of them slow, with a limit and bad documentation.

```mermaid
flowchart TB
  A[Shop] -- webhook --> C[Connector] --> B[Sales]
  B -- every 5 minutes --> C --> A
  C --> L[(What belongs together)]
```

**Not part of it:** an interface with many settings.

**In an interview, you can talk about** who is right when both changed the same address, and how you told the customer about 400 doubles.
## ask: Before you begin
read: work-at-the-customer
- [ ] One page says what is kept the same, in which direction, and what isn't
- [ ] For each field, it's written down which system is right
- [ ] It names a number that shows whether it helps
## match: Who is who?
solve: one-record-from-three-sources, names-that-sound-the-same
- [ ] Customers are matched by email and phone, also if they are written differently
- [ ] Doubtful cases go into a list for a person, and aren't guessed
- [ ] You know how many are wrong, from 100 that you checked by hand
## sync: Keep it the same
read: queues-and-failure, apis-that-last
solve: is-it-really-from-them, try-again-but-not-for-ever
- [ ] A change is on the other side within a minute
- [ ] Changes don't go around in circles forever
- [ ] Forged webhooks are refused, and double ones do nothing
- [ ] The limit of the slow system is never exceeded
> hint: Remember what you wrote yourself. If exactly that comes back, ignore it.
## night: When it breaks at night
read: find-the-bug
solve: the-fuse, do-both-sides-agree
- [ ] One system can be away for an hour, and everything is the same again afterwards
- [ ] Once a day, both sides are compared, and differences are reported
- [ ] One bad record doesn't stop the others
## hand: Hand it over
read: pipelines-you-can-repeat
- [ ] Somebody else has set it up with your guide, while you only watched
- [ ] The guide says what to do for the three most likely alarms
- [ ] Keys aren't in the code, and can be changed without a release
