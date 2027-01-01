# What Happens When You Open a Page?
Computer science basics
The favorite question about networks, from the address to the first picture.
quiz: three-messages-to-say-hello, tcp-and-udp, slow-start
---
You type `https://example.com/cats` and press Enter. This question is popular as everybody can go as deep as they like. Here is the way, with the words that should come up.

```mermaid
sequenceDiagram
  participant B as Browser
  participant D as DNS
  participant S as Server
  B->>D: Where is example.com?
  D-->>B: 203.0.113.7
  B->>S: TCP: SYN
  S-->>B: SYN and ACK
  B->>S: ACK
  B->>S: TLS: hello, these ciphers
  S-->>B: my certificate and key
  B->>S: GET /cats
  S-->>B: 200, HTML
```

1. **DNS** turns the name into an address. The browser, the system and the provider each have a cache. Only if none of them knows does the question go from the root to `.com` to the server of the domain.
2. **TCP** opens a connection, with three messages. It makes sure that bytes arrive, in order and once. That costs one round trip.
3. **TLS** checks who the server is, with a certificate that a known authority signed. Both agree on a key. With TLS 1.3, that is one more round trip. HTTP/3 uses QUIC over UDP, and does both in one.
4. **HTTP**: the request has a method, a path and headers. In front of the real server there is often a CDN or a load balancer.
5. **The server** checks who you are, asks a cache or a database, and answers with a status, headers and a body.
6. **The browser** reads the HTML, and finds styles, scripts and pictures, which it gets next. Then it draws. ([How a browser draws](/learn/how-a-browser-draws) has the rest.)

## TCP or UDP?

TCP repeats what was lost, and everybody behind it waits. That is right for pages, mails and files. UDP just sends. That is right for calls and games, where an old packet is worth nothing.

## Status codes in one line each

200 fine, 201 created, 301 moved for good, 304 you still have it, 400 your request is wrong, 401 who are you, 403 I know you and it's still no, 404 not there, 409 conflict, 429 too many, 500 our mistake, 503 too busy.

## Where does the time go?

Mostly into waiting, not into sending. So: fewer round trips, servers closer to people, keep connections open, and cache what doesn't change.
