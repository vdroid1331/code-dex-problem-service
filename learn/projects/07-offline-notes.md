# Notes That Work Offline
track: Mobile
level: medium
hours: 30
skills: local database, sync, background work
An app that is always ready: write in a tunnel, and find it on your tablet later.
---
For Android, iOS, Flutter or React Native. The phone has the truth, and the server is only there to share it.

```mermaid
flowchart TB
  S[Screen] <--> D[(Database on the phone)]
  D --> O[Outbox] --> N[Sync] <--> A[API]
  N --> D
```

**Not part of it:** pictures and working together in the same note.

**In an interview, you can talk about** who wins when two devices change the same note, and why the id is made on the phone.
## local: The phone comes first
read: apps-without-a-connection
solve: from-the-disk-first, the-life-of-a-screen
- [ ] Notes can be written, changed, found and deleted without any connection
- [ ] The screen only ever reads from the database on the phone
- [ ] If the system ends the app while you write, nothing is lost
## screens: Screens
solve: back-and-back-again, turned-sideways, only-what-can-be-seen
- [ ] Turning the phone keeps the text, the cursor and the place in the list
- [ ] 10,000 notes scroll without stuttering
- [ ] It works with the largest letters, and with a screen reader
## outbox: Send it later
read: queues-and-failure
solve: written-on-the-train, upload-it-when-there-is-wi-fi
- [ ] Changes wait in an outbox, and go out in the right order
- [ ] They are also sent when the app isn't open
- [ ] Sending the same change twice does no harm
> hint: Use what the system has for it: WorkManager on Android, and BGTaskScheduler on iOS.
## conflict: Two devices
solve: two-phones-one-note, deleted-or-not-yet
- [ ] A note that was changed on two devices loses nothing without a question
- [ ] A deleted note doesn't come back from the other device
- [ ] The rule is written down in the README, with an example
## release: Ready for others
read: tests-you-can-trust
solve: from-version-3-to-version-9
- [ ] An update from your first version keeps all notes, and a test proves it
- [ ] Tests switch the connection off and on in the middle of sending
- [ ] Somebody else has used it for a week, and you have fixed what they found
