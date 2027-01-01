# Apps That Work in a Tunnel
Web and mobile
What makes a phone different: it forgets, it loses the connection, and its battery is not yours.
quiz: gone-after-five-minutes, offline-first, sent-twice-from-the-tunnel, the-old-version-lives-on
---
A server runs in a cool room with a good connection. An app lives in a pocket. Three things are different.

## 1. It can end at any time

The user switches to a call, memory gets short, and the system ends your app without asking. After that, they expect to be exactly where they were.

| What | Keep it |
|---|---|
| Scroll position, text being written | In the saved state of the screen |
| Data that is shown | Load it again, or from the local database |
| Anything the user has made | On the disk, **at once** |

Turning the phone also builds the screen again on Android. So data belongs into something that outlives the screen, such as a view model.

## 2. The connection is a matter of luck

Read from a database **on the phone**, always. The network only updates it:

```mermaid
flowchart LR
  S[Screen] <--> D[(Local database)]
  D --> O[Outbox] -->|when there is a connection| N[Server]
  N -->|what is new| D
```

So the screen is there at once, and there is only one way for data.

What the user does goes into an **outbox** and is shown right away. It's sent later, in order, and again if it fails. As it can arrive twice, each entry has an id made on the phone, and the server takes each id only once.

And if two devices change the same note? "The last one wins" is simple and loses work. Better: compare each field. Or ask. Decide it before you build, not after the first complaint.

## 3. The main thread draws

60 pictures a second are 16 ms each. Reading a file, decoding a picture or a large JSON doesn't belong there. Long lists make only the rows that can be seen, and use them again. That's also why a picture can appear in the wrong row: it arrived after the row was used for somebody else. Check whether it's still wanted.

## The store is no deploy

Once it's out, you can't take it back. Some users stay on an old version for years. So:

- Release to 1 percent first, and look at the crashes.
- Put risky things behind a switch on the server.
- Never remove from the API what old versions need.
- Have a way to say "please update", before you need it.
