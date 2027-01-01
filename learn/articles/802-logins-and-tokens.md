# Logins: Passwords, Sessions and Tokens
Web and mobile
What to store, what to send, and how to take it back.
quiz: where-do-passwords-go, what-the-salt-does, inside-a-token, a-token-cant-be-taken-back, the-other-tab
---
Two questions that are often mixed up: **authentication** is "who are you?", **authorization** is "may you do this?" A 401 is for the first, a 403 for the second.

## Passwords

Never store them, not even encrypted, as whoever has the key has all of them. Store a **slow hash** with a salt: Argon2, scrypt or bcrypt. The *salt* is random for each user, so equal passwords look different, and nobody can prepare a table. *Slow* means that an attacker can try thousands a second, and not billions.

On a login, say "email or password is wrong", not which one. Limit the tries.

## Session or token

| | Session | Signed token (JWT) |
|---|---|---|
| The client has | A random id | Who it is, until when, and a signature |
| The server | Looks it up each time | Only checks the signature |
| Log out | Delete it, done | It stays valid until it ends |
| Good for | One app with its server | Several services |

What is in a JWT can be **read by everybody**. It's signed, not encrypted. So no secrets in there.

## Both: a short and a long one

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Auth service
  participant S as Other services
  B->>A: log in
  A-->>B: access token (15 min) + refresh token (30 days, cookie)
  B->>S: request with access token
  Note over B,S: after 15 minutes
  B->>A: refresh
  A-->>B: new access token + new refresh token
```

The short one is checked everywhere without asking anyone. The long one goes only to one place, which can refuse it. Each is used **once**: if an old one turns up, somebody has stolen it, and all of them are ended.

## Where does the browser keep it?

In a cookie with `HttpOnly` (scripts can't read it), `Secure` (only over HTTPS) and `SameSite` (other sites can't send it along). What is in `localStorage` can be read by any script that gets into your page.

- **XSS:** foreign code runs in your page. Never put text from users into HTML as it is.
- **CSRF:** another page makes your browser send a request, and the cookie goes along. `SameSite` helps, and a token in the form.

## Log in with another site

OAuth is about *rights*, and OpenID Connect adds *who it is*. Your app gets a code through the browser, and exchanges it behind the scenes. PKCE makes sure that only the one who began can finish. Your app never sees the password.
