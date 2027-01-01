# A Chat With Rooms
track: Backend
level: medium
hours: 30
skills: WebSockets, Redis, databases, scaling
Messages that arrive at once, in the right order and exactly once, also with two servers and a bad connection.
---
Sending a message to everybody is ten lines. What counts is the rest: who was offline, what comes twice, and how does it reach somebody on another server?

```mermaid
flowchart TB
  A[Asha] <--> S1[Server 1] <--> P[(Pub/sub)] <--> S2[Server 2] <--> B[Ben]
  S1 --> D[(Messages)]
  S2 --> D
```

**Not part of it:** pictures, calls and encryption from end to end.

**In an interview, you can talk about** the order of messages, delivery "at least once", and what a server does when 10,000 connections come back at the same time.
## rooms: Rooms
read: what-happens-when-you-open-a-page
- [ ] People in a room see new messages without loading the page again
- [ ] Nobody can read or write in a room they aren't in, also not by sending requests by hand
- [ ] Messages are saved before others see them
## history: What did I miss?
read: databases
solve: a-place-to-go-on-from
- [ ] Older messages are loaded in pages while scrolling up
- [ ] After a broken connection, exactly the missing messages arrive
- [ ] The page after the 10,000th message is as fast as the first
> hint: Ask for "after message 4711", and not for "page 7". Pages move when something new comes.
## once: Once, and in order
read: queues-and-failure
solve: pay-only-once, saved-saved-saved
- [ ] A message that is sent again after a time-out is there only once
- [ ] The sender sees whether a message waits, was sent or has failed
- [ ] Everybody sees the same order
> hint: The client makes an id for each message. The server keeps it, and ignores the second one.
## two: Two servers
read: more-data-than-one-machine
solve: message-broker
- [ ] Two people on different servers can talk
- [ ] One server can be stopped, and its users go on with the other one
- [ ] Clients don't all come back in the same second
## people: Who is there?
- [ ] It shows who is online, and who writes at the moment
- [ ] Somebody who closes the laptop is offline after at most a minute
- [ ] A test with 500 connections is in the README, with memory and delay
