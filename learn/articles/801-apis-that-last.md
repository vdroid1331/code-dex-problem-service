# APIs That Last
Web and mobile
Clear addresses, honest status codes, and changes that break nobody.
quiz: may-a-get-change-something, send-it-again, 401-or-403, a-new-field, page-50-000
---
An interface is a promise. You can rewrite the code behind it every week, but not what others rely on.

## Things and verbs

Addresses name **things**, the method says what happens to them:

| Request | Means | Can be repeated? |
|---|---|---|
| `GET /orders/42` | Read | Yes, and it changes nothing |
| `POST /orders` | Make a new one | No |
| `PUT /orders/42` | Replace it | Yes |
| `PATCH /orders/42` | Change a part | Depends |
| `DELETE /orders/42` | Remove | Yes, it stays removed |

## Twice is normal

The network breaks after the server has saved the order, and before the answer arrives. The app tries again. Without protection, there are two orders. So let the client send a key of its own (`Idempotency-Key`), keep it with the result, and answer the second time with the same result.

## Lists in pages

Return at most 20 or 100, never all. With `?page=5000`, the database counts through everything before it. For long or quickly changing lists, a **cursor** is better: "the next 20 after this id". It is always fast, and nothing is shown twice when something new comes in.

## Errors help the one who reads them

```json
{
  "error": {
    "code": "card_expired",
    "message": "The card has expired.",
    "field": "card.expiry"
  }
}
```

Programs read the code, people read the message. Use the right status: 4xx means "change your request", 5xx means "try again later". Never 200 with an error inside.

## Change without breaking

Adding an optional field is fine. Removing one, renaming one, or making one required breaks someone. So: add the new one, support both for a while, see in the logs who still uses the old one, and remove it then. A version in the path (`/v2`) is the last resort, as you then run two of everything.

## The small things

Money in the smallest unit as a whole number, never as a float. Times in UTC, in ISO 8601. Ids as text, as JavaScript can't count beyond 2⁵³ exactly. And limit how often one client may ask: 429, with a hint when to come back.
