=== Log In, Log Out | medium | Security, Authentication
Write the login of a server that keeps its users in memory.

| Request | Answer |
|---|---|
| `POST /signup` with `{"name", "password"}` | `201`, or `409` if the name is taken |
| `POST /login` with `{"name", "password"}` | `200` with `{"token": "…"}`, or `401` |
| `GET /me` | `200` with `{"name": "…"}`, or `401` |
| `POST /logout` | `204`, or `401` |

The last two need the header `Authorization: Bearer` with the token. Each login makes a token of its own, which nobody can guess. It ends with the logout, and after 1,800 seconds in which it wasn't used. `now()` is the time in seconds.

Answers other than those with a `{` above have no body. In the tests, `$token` stands for whatever token you have made, and `wait 60` moves the time.
--- notes
- Store no password, but a slow hash of it with a salt: `scrypt`, `bcrypt` or Argon2. Then a copy of the database is worth little. Tests can't see this, so check it yourself.
- Compare hashes with a function that always takes the same time.
- An unknown name and a wrong password get the same answer. Otherwise, anybody could find out who has an account. Here, signing up still tells it, which real pages solve with an email.
- A token comes from a source that is made for secrets, such as `crypto.randomBytes` or `secrets`, and not from `Math.random`.
- "Not used for 30 minutes" means that each request moves the end. Most services add a longest time as well.
--- js
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');

const users = new Map(), sessions = new Map();

const hash = (password, salt) => scryptSync(password, salt, 32, { N: 1024 });

function handle({ path, headers, body }) {
    if(path === '/signup') {
        if(users.has(body.name)) return { status: 409 };
        const salt = randomBytes(16);
        users.set(body.name, { salt, hash: hash(body.password, salt) });
        return { status: 201 };
    }
    if(path === '/login') {
        const user = users.get(body.name);
        if(!user || !timingSafeEqual(user.hash, hash(body.password, user.salt))) return { status: 401 };
        const token = randomBytes(32).toString('base64url');
        sessions.set(token, { name: body.name, until: now() + 1800 });
        return { status: 200, body: { token } };
    }
    const token = headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const session = sessions.get(token);
    if(!session || session.until <= now()) return { status: 401 };
    if(path === '/logout') {
        sessions.delete(token);
        return { status: 204 };
    }
    session.until = now() + 1800;
    return { status: 200, body: { name: session.name } };
}
--- py
import hashlib, hmac, os, secrets

users, sessions = {}, {}

def hash_of(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=1024, r=8, p=1)

def handle(request):
    path, body = request["path"], request["body"]
    if path == "/signup":
        if body["name"] in users: return {"status": 409}
        salt = os.urandom(16)
        users[body["name"]] = (salt, hash_of(body["password"], salt))
        return {"status": 201}
    if path == "/login":
        user = users.get(body["name"])
        if not user or not hmac.compare_digest(user[1], hash_of(body["password"], user[0])): return {"status": 401}
        token = secrets.token_urlsafe(32)
        sessions[token] = {"name": body["name"], "until": now() + 1800}
        return {"status": 200, "body": {"token": token}}
    kind, _, token = request["headers"].get("authorization", "").partition(" ")
    session = sessions.get(token) if kind == "Bearer" else None
    if not session or session["until"] <= now(): return {"status": 401}
    if path == "/logout":
        del sessions[token]
        return {"status": 204}
    session["until"] = now() + 1800
    return {"status": 200, "body": {"name": session["name"]}}
--- trap
session.until = now() + 1800;\n    return => return
--- test
POST /signup {"name": "ada", "password": "secret"}
POST /login {"name": "ada", "password": "wrong"}
POST /login {"name": "ada", "password": "secret"} > $token
GET /me | Authorization: Bearer {{token}}
POST /logout | Authorization: Bearer {{token}}
GET /me | Authorization: Bearer {{token}}
--- test
POST /login {"name": "bo", "password": "x"}
GET /me
GET /me | Authorization: Bearer abc
POST /signup {"name": "bo", "password": "x"}
POST /signup {"name": "bo", "password": "y"}
--- test
POST /signup {"name": "ada", "password": "a"}
POST /login {"name": "ada", "password": "a"} > $token
wait 1799
GET /me | Authorization: Bearer {{token}}
wait 1799
GET /me | Authorization: Bearer {{token}}
wait 1800
GET /me | Authorization: Bearer {{token}}
POST /logout | Authorization: Bearer {{token}}
--- test
POST /signup {"name": "ada", "password": "a"}
POST /signup {"name": "bo", "password": "b"}
POST /login {"name": "ada", "password": "b"}
POST /login {"name": "ada", "password": "a"} > $token:phone
POST /login {"name": "ada", "password": "a"} > $token:laptop
POST /login {"name": "bo", "password": "b"} > $token:bo
POST /logout | Authorization: Bearer {{phone}}
GET /me | Authorization: Bearer {{phone}}
GET /me | Authorization: Bearer {{laptop}}
GET /me | Authorization: Bearer {{bo}}
GET /me | Authorization: Basic {{bo}}
POST /logout
=== Do You Trust This Token? | hard | Security, Authentication
`GET /me` needs the header `Authorization: Bearer` with a JSON Web Token. This is a text with three parts, and dots between them: `header.payload.signature`. Each is written in base64url without `=` at the end.

Only answer `200` with `{"user": "…"}`, the `sub` of the payload, if all of this is right:

- There are three parts, and the first two are objects in JSON.
- `alg` in the header is `HS256`, and nothing else.
- The signature is the HMAC with SHA-256 of `header.payload`, as it was sent, with the key `"correct horse"`.
- `exp` in the payload is a number, and later than `now()`.
- `nbf`, if it is there, is not later than `now()`.
- `aud` is `"shop"`, or a list that contains it.

Otherwise, answer `401` without a body. Write the check yourself, with the functions for HMAC of your language.
--- paper
[JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519) (RFC 7519)
--- notes
The payload is only encoded, and not encrypted: anybody can read it. The signature says that nobody has changed it.

Two famous mistakes are about `alg`. A token can say `none`, and some libraries then asked for no signature. Or it says `HS256` where the server expects `RS256`, and the public key becomes the secret of an HMAC. So the server decides which algorithm it takes, and not the token.

Without `aud`, a token that was made for another service with the same key would work here, too. Compare the signature in constant time, or the time of the answer tells how many characters are right.

In a real project, take a library, and give it the list of algorithms.
--- js
const { createHmac, timingSafeEqual } = require('node:crypto');

const KEY = 'correct horse';
const decode = part => JSON.parse(Buffer.from(part, 'base64url').toString());

function verify(token) {
    const parts = token.split('.');
    if(parts.length !== 3) return null;
    const expected = createHmac('sha256', KEY).update(`${parts[0]}.${parts[1]}`).digest();
    const signature = Buffer.from(parts[2], 'base64url');
    if(signature.length !== expected.length || !timingSafeEqual(signature, expected)) return null;
    const [header, payload] = [decode(parts[0]), decode(parts[1])];
    if(header.alg !== 'HS256') return null;
    if(typeof payload.exp !== 'number' || payload.exp <= now() || payload.nbf > now()) return null;
    return [payload.aud].flat().includes('shop') ? payload : null;
}

function handle({ headers }) {
    let payload = null;
    try {
        payload = verify(headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? '');
    } catch { /* no JSON */ }
    return payload ? { status: 200, body: { user: payload.sub } } : { status: 401 };
}
--- py
import base64, hashlib, hmac, json

KEY = b"correct horse"

def decode(part):
    return base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))

def verify(token):
    header, payload, signature = token.split(".")
    expected = hmac.new(KEY, f"{header}.{payload}".encode(), hashlib.sha256).digest()
    if not hmac.compare_digest(decode(signature), expected): return None
    header, payload = json.loads(decode(header)), json.loads(decode(payload))
    if header.get("alg") != "HS256": return None
    end, start, audience = payload.get("exp"), payload.get("nbf", 0), payload.get("aud")
    if type(end) not in (int, float) or end <= now() or start > now(): return None
    return payload if "shop" in (audience if isinstance(audience, list) else [audience]) else None

def handle(request):
    kind, _, token = request["headers"].get("authorization", "").partition(" ")
    try: payload = verify(token) if kind == "Bearer" else None
    except ValueError: payload = None
    return {"status": 200, "body": {"user": payload["sub"]}} if payload else {"status": 401}
--- trap
if(header.alg !== 'HS256') return null; => if(header.alg === 'none') return payload;
--- test
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop","exp":1800000060};correct horse>
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop","exp":1800000060};another key>
wait 60
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop","exp":1800000060};correct horse>
--- test
GET /me
GET /me | Authorization: Bearer hello
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"bo","aud":["news","shop"],"exp":1800000001};correct horse>
--- test
GET /me | Authorization: Bearer JWT<{"alg":"none"};{"sub":"eve","aud":"shop","exp":1900000000};correct horse>
GET /me | Authorization: Bearer JWT<{"alg":"HS512"};{"sub":"eve","aud":"shop","exp":1900000000};correct horse>
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"news","exp":1900000000};correct horse>
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","exp":1900000000};correct horse>
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop"};correct horse>
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop","exp":"1900000000"};correct horse>
--- test
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop","exp":1900000000,"nbf":1800000010};correct horse>
wait 10
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop","exp":1900000000,"nbf":1800000010};correct horse>
GET /me | Authorization: Basic JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop","exp":1900000000};correct horse>
GET /me | Authorization: Bearer JWT<{"alg":"HS256"};{"sub":"ada","aud":"shop","exp":1900000000};correct horse>x.y
GET /me | Authorization: Bearer JWT<hello;{"sub":"ada","aud":"shop","exp":1900000000};correct horse>
GET /me | Authorization: Bearer a.b.
=== The Stolen Ticket | hard | Security, Authentication
Short tokens are safer, so a page gets a new one every few minutes with a *refresh token*. If that is stolen, it should be noticed. So each can be used only once, and is replaced by a new one.

- `POST /login` with `{"user": "ada"}` answers `200` with `{"refresh": "…"}`, a new refresh token. (There is no password here.)
- `POST /refresh` with `{"refresh": "…"}` answers `200` with a new one, and the old one is used up.
- If one comes that was used up already, there are two people who have it. Nobody knows who is the thief, so all tokens of this login end at once. Answer `401`, here and for each of them later.
- A token that wasn't used for 7 days (604,800 seconds) is over, and an unknown one never worked. Answer `401`.

Other logins of the same user go on. `401` has no body. `now()` is the time in seconds.
--- notes
This is *refresh token rotation with reuse detection*. All tokens of one login form a family. Whoever comes second with the same token, thief or owner, ends it for both. The owner logs in again, and the thief is out.

It is not enough to refuse the old token: then a thief who was faster would keep the newest one for ever.

In a real server, only a hash of the tokens is stored. And two open tabs of the same browser may refresh at the same moment, so some services accept the old token for a few more seconds.
--- js
const { randomBytes } = require('node:crypto');

const tokens = new Map();

function issue(family) {
    const refresh = randomBytes(32).toString('base64url');
    tokens.set(refresh, { family, isUsed: false, until: now() + 604800 });
    return { status: 200, body: { refresh } };
}

function handle({ path, body }) {
    if(path === '/login') return issue({ isOver: false });
    const token = tokens.get(body.refresh);
    if(!token || token.family.isOver || token.until <= now()) return { status: 401 };
    if(token.isUsed) {
        token.family.isOver = true;
        return { status: 401 };
    }
    token.isUsed = true;
    return issue(token.family);
}
--- py
import secrets

tokens = {}

def issue(family):
    refresh = secrets.token_urlsafe(32)
    tokens[refresh] = {"family": family, "used": False, "until": now() + 604800}
    return {"status": 200, "body": {"refresh": refresh}}

def handle(request):
    if request["path"] == "/login": return issue({"over": False})
    token = tokens.get(request["body"]["refresh"])
    if not token or token["family"]["over"] or token["until"] <= now(): return {"status": 401}
    if token["used"]:
        token["family"]["over"] = True
        return {"status": 401}
    token["used"] = True
    return issue(token["family"])
--- trap
token.family.isOver = true; =>
--- test
POST /login {"user": "ada"} > $refresh:a
POST /refresh {"refresh": "{{a}}"} > $refresh:b
POST /refresh {"refresh": "{{a}}"}
POST /refresh {"refresh": "{{b}}"}
--- test
POST /refresh {"refresh": "abc"}
POST /login {"user": "ada"} > $refresh:a
wait 604799
POST /refresh {"refresh": "{{a}}"} > $refresh:b
wait 604800
POST /refresh {"refresh": "{{b}}"}
--- test
POST /login {"user": "ada"} > $refresh:phone
POST /login {"user": "ada"} > $refresh:laptop
POST /refresh {"refresh": "{{phone}}"} > $refresh:phone2
POST /refresh {"refresh": "{{phone2}}"} > $refresh:phone3
POST /refresh {"refresh": "{{phone}}"}
POST /refresh {"refresh": "{{phone3}}"}
POST /refresh {"refresh": "{{laptop}}"} > $refresh:laptop2
POST /refresh {"refresh": "{{laptop2}}"} > $refresh:laptop3
--- test
POST /login {"user": "ada"} > $refresh:a
POST /refresh {"refresh": "{{a}}"} > $refresh:b
wait 604800
POST /refresh {"refresh": "{{a}}"}
POST /login {"user": "ada"} > $refresh:c
POST /refresh {"refresh": "{{c}}"} > $refresh:d
POST /refresh {"refresh": "{{d}}"} > $refresh:e
POST /refresh {"refresh": "{{d}}"}
POST /refresh {"refresh": "{{d}}"}
POST /refresh {"refresh": "{{e}}"}
=== Is It Really From Them? | medium | Security, Webhooks
A payment service calls `POST /webhook` whenever something happens. Anybody could send such a request, so each has the header `X-Signature`, such as `t=1800000000,v1=5257a8…`.

- `v1` is the HMAC with SHA-256, in hexadecimal, of the time, a dot, and the body **as it was sent**: `1800000000.{"id": …}`. The key is `"whsec"`.
- If the header is missing or the signature is wrong, answer `400`. Also if `t` is more than 300 seconds before or after `now()`.
- Otherwise answer `200`. An event has an `id`, and can come several times: count each only once.

The body is `{"id": "e1", "type": "paid", "amount": 20}`. `GET /total` answers `200` with `{"total": 20}`, the sum of all events of the type `paid`. The other answers have no body.

`rawBody` (`raw_body` in Python) of a request is the body as it was sent.
--- notes
The body has to be checked as it came. Reading the JSON and writing it again changes spaces or the order of fields, and the signature doesn't fit any more. That is the most common reason why webhooks "don't work", because many frameworks read the JSON on their own.

Without the time, somebody who saw one request could send it again next week. The time is a part of what is signed, so it can't be changed.

The sender tries again until it gets a `200`, so events come twice. Remember the ids, and answer `200` for those, too. Otherwise, it would try for days.
--- js
const { createHmac, timingSafeEqual } = require('node:crypto');

const seen = new Set();
let total = 0;

function isGenuine(signature = '', rawBody) {
    const [, time, given] = signature.match(/^t=(\d+),v1=([0-9a-f]{64})$/) ?? [];
    if(!time || Math.abs(now() - time) > 300) return false;
    const expected = createHmac('sha256', 'whsec').update(`${time}.${rawBody}`).digest();
    return timingSafeEqual(Buffer.from(given, 'hex'), expected);
}

function handle({ path, headers, body, rawBody }) {
    if(path === '/total') return { status: 200, body: { total } };
    if(!isGenuine(headers['x-signature'], rawBody)) return { status: 400 };
    if(!seen.has(body.id) && body.type === 'paid') total += body.amount;
    seen.add(body.id);
    return { status: 200 };
}
--- py
import hashlib, hmac, re

seen, total = set(), 0

def is_genuine(signature, raw_body):
    match = re.fullmatch(r"t=(\d+),v1=([0-9a-f]{64})", signature)
    if not match or abs(now() - int(match[1])) > 300: return False
    expected = hmac.new(b"whsec", f"{match[1]}.{raw_body}".encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(match[2], expected)

def handle(request):
    global total
    if request["path"] == "/total": return {"status": 200, "body": {"total": total}}
    if not is_genuine(request["headers"].get("x-signature", ""), request["raw_body"]): return {"status": 400}
    event = request["body"]
    if event["id"] not in seen and event["type"] == "paid": total += event["amount"]
    seen.add(event["id"])
    return {"status": 200}
--- trap
isGenuine(headers['x-signature'], rawBody) => isGenuine(headers['x-signature'], JSON.stringify(body))
--- test
POST /webhook {"id": "e1", "type": "paid", "amount": 20} | X-Signature: t=1800000000,v1=HMAC<whsec;1800000000.{"id": "e1", "type": "paid", "amount": 20}>
POST /webhook {"id": "e1", "type": "paid", "amount": 20} | X-Signature: t=1800000000,v1=HMAC<whsec;1800000000.{"id": "e1", "type": "paid", "amount": 20}>
GET /total
--- test
POST /webhook {"id": "e1", "type": "paid", "amount": 9999} | X-Signature: t=1800000000,v1=HMAC<whsec;1800000000.{"id": "e1", "type": "paid", "amount": 20}>
POST /webhook {"id": "e1", "type": "paid", "amount": 20}
GET /total
--- test
POST /webhook {"id":"e1","type":"paid","amount":5} | X-Signature: t=1799999700,v1=HMAC<whsec;1799999700.{"id":"e1","type":"paid","amount":5}>
POST /webhook {"id":"e2","type":"paid","amount":5} | X-Signature: t=1799999699,v1=HMAC<whsec;1799999699.{"id":"e2","type":"paid","amount":5}>
POST /webhook {"id":"e3","type":"paid","amount":5} | X-Signature: t=1800000000,v1=HMAC<whsec;1799999699.{"id":"e3","type":"paid","amount":5}>
POST /webhook {"id":"e4","type":"refused","amount":5} | X-Signature: t=1800000300,v1=HMAC<whsec;1800000300.{"id":"e4","type":"refused","amount":5}>
GET /total
--- test
POST /webhook {"amount":15,  "type":"paid", "id":"x"} | X-Signature: t=1800000000,v1=HMAC<whsec;1800000000.{"amount":15,  "type":"paid", "id":"x"}>
POST /webhook {"id":"y","type":"paid","amount":1} | X-Signature: t=1800000000,v1=HMAC<other;1800000000.{"id":"y","type":"paid","amount":1}>
POST /webhook {"id":"y","type":"paid","amount":1} | X-Signature: v1=HMAC<whsec;1800000000.{"id":"y","type":"paid","amount":1}>
POST /webhook {"id":"y","type":"paid","amount":1} | X-Signature: t=1800000000,v1=abc
wait 400
POST /webhook {"id":"x","type":"paid","amount":15} | X-Signature: t=1800000400,v1=HMAC<whsec;1800000400.{"id":"x","type":"paid","amount":15}>
POST /webhook {"id":"z","type":"paid","amount":2} | X-Signature: t=1800000000,v1=HMAC<whsec;1800000000.{"id":"z","type":"paid","amount":2}>
GET /total
=== Not Yours | medium | Security, Authorization
Who somebody is was already checked, and is in the header `X-User`. Your server decides what they may do with documents. Those in `given.admins` are admins.

- Without `X-User`, answer `401`.
- `POST /documents` with `{"text": "…"}` answers `201` with `{"id": 1, "owner": "ada", "text": "…"}`. The owner is whoever sent it, whatever the body says.
- `GET /documents/1` answers `200` with the document, for its owner, for those it is shared with, and for admins.
- `POST /documents/1/share` with `{"with": "bo"}` answers `204`. Only the owner may do this.
- `DELETE /documents/1` answers `204`, for the owner and admins.

Whoever may not even read a document gets `404`, as if it weren't there. Whoever may read it, but not do what they ask for, gets `403`. Only the answers with a document have a body.
--- notes
To look only at whether somebody is logged in is the most common hole in real servers: change the number in the address, and read what belongs to others (IDOR, or "broken access control").

`401` means "I don't know who you are", and `403` "I know, and you may not". Where the number alone tells something, `404` is better than `403`: it doesn't say that document 7 exists.

Put the rules into one function that answers what somebody may do with a document, and ask it everywhere. Rules that are spread over all addresses are forgotten at the next one.
--- js
const documents = new Map();

function rightsOf(user, { owner, sharedWith }) {
    const isAdmin = given.admins.includes(user);
    return {
        read: user === owner || isAdmin || sharedWith.has(user),
        share: user === owner,
        remove: user === owner || isAdmin
    };
}

function handle({ method, path, headers, body }) {
    const user = headers['x-user'];
    if(!user) return { status: 401 };
    if(path === '/documents') {
        const document = { id: documents.size + 1, owner: user, text: body.text, sharedWith: new Set() };
        documents.set(document.id, document);
        return { status: 201, body: show(document) };
    }
    const [, , id, action] = path.split('/');
    const document = documents.get(Number(id));
    const may = document && !document.isDeleted && rightsOf(user, document);
    if(!may?.read) return { status: 404 };
    if(method === 'GET') return { status: 200, body: show(document) };
    if(!(action === 'share' ? may.share : may.remove)) return { status: 403 };
    if(action === 'share') document.sharedWith.add(body.with);
    else document.isDeleted = true;
    return { status: 204 };
}

const show = ({ id, owner, text }) => ({ id, owner, text });
--- py
documents, shared = {}, {}
last = 0

def rights_of(user, document):
    is_owner, is_admin = user == document["owner"], user in given["admins"]
    return {"read": is_owner or is_admin or user in shared[document["id"]], "share": is_owner, "delete": is_owner or is_admin}

def handle(request):
    global last
    user, body = request["headers"].get("x-user"), request["body"]
    if not user: return {"status": 401}
    if request["path"] == "/documents":
        last += 1
        documents[last], shared[last] = {"id": last, "owner": user, "text": body["text"]}, set()
        return {"status": 201, "body": documents[last]}
    _, _, id, *action = request["path"].split("/")
    document = documents.get(int(id))
    may = rights_of(user, document) if document else {"read": False}
    if not may["read"]: return {"status": 404}
    if request["method"] == "GET": return {"status": 200, "body": document}
    if not may["share" if action else "delete"]: return {"status": 403}
    if action: shared[document["id"]].add(body["with"])
    else: del documents[document["id"]]
    return {"status": 204}
--- trap
if(!may?.read) return { status: 404 }; => if(!may) return { status: 404 };\n    if(!may.read) return { status: 403 };
--- test
given {"admins": ["root"]}
POST /documents {"text": "Hello"} | X-User: ada
GET /documents/1 | X-User: bo
POST /documents/1/share {"with": "bo"} | X-User: ada
GET /documents/1 | X-User: bo
DELETE /documents/1 | X-User: bo
--- test
given {"admins": ["root"]}
POST /documents {"text": "a", "owner": "bo"} | X-User: ada
GET /documents/1
GET /documents/2 | X-User: ada
DELETE /documents/1 | X-User: ada
GET /documents/1 | X-User: ada
--- test
given {"admins": ["root"]}
POST /documents {"text": "a"} | X-User: ada
POST /documents/1/share {"with": "eve"} | X-User: eve
POST /documents/1/share {"with": "eve"} | X-User: root
GET /documents/1 | X-User: root
DELETE /documents/1 | X-User: eve
DELETE /documents/1 | X-User: root
GET /documents/1 | X-User: ada
--- test
given {"admins": []}
POST /documents {"text": "a"} | X-User: ada
POST /documents {"text": "b"} | X-User: bo
POST /documents/2/share {"with": "ada"} | X-User: bo
POST /documents/2/share {"with": "cy"} | X-User: ada
GET /documents/2 | X-User: cy
GET /documents/1 | X-User: bo
GET /documents/2 | X-User: ada
DELETE /documents/2 | X-User: cy
DELETE /documents/2 | X-User: bo
DELETE /documents/2 | X-User: bo
POST /documents {"text": "c"} | X-User: cy
=== Only From This Folder | medium | Security, HTTP
Your server sends files. All files that there are are in `given.files`, an object with full paths and contents: `{"/public/a.txt": "Hello", "/secret.txt": "…"}`.

`GET /files/a.txt` answers `200` with the content of `/public/a.txt`. Only what is in the folder `/public` may be sent. The part after `/files/` can have folders, `.` and `..`, and characters written as `%20`:

- First decode it, once.
- Then work out which file is meant: `.` is the same folder, `..` the one above, and several `/` count as one.
- If the file is outside of `/public`, or there is none, answer `404` without a body.

A path such as `docs/../a.txt` stays inside and is fine. `path` of a request is not decoded.
--- notes
The order decides: decode, then resolve, then check, and use exactly the path that was checked. Whoever looks for `..` before decoding misses `%2e%2e`. Whoever removes `../` from the text turns `....//` into `../`. And whoever decodes twice lets in `%252e`.

Checking that the result begins with `/public` is not enough, because `/public-old` does, too. It has to be `/public/`.

On a real disk, links can lead out of the folder, so ask the system for the real path (`realpath`). Best of all is not to take paths from users, but a number that belongs to a file.
--- js
const { posix } = require('node:path');

function handle({ path }) {
    const file = posix.normalize(`/public/${decodeURIComponent(path.slice('/files/'.length))}`);
    if(!file.startsWith('/public/') || !Object.hasOwn(given.files, file)) return { status: 404 };
    return { status: 200, body: given.files[file] };
}
--- py
import posixpath
from urllib.parse import unquote

def handle(request):
    file = posixpath.normpath("/public/" + unquote(request["path"].removeprefix("/files/")))
    if not file.startswith("/public/") or file not in given["files"]: return {"status": 404}
    return {"status": 200, "body": given["files"][file]}
--- trap
file.startsWith('/public/') => file.startsWith('/public')
--- test
given {"files": {"/public/a.txt": "Hello", "/secret.txt": "Top secret"}}
GET /files/a.txt
GET /files/../secret.txt
GET /files/%2e%2e/secret.txt
--- test
given {"files": {"/public/a.txt": "Hello", "/public/docs/my plan.txt": "Plan"}}
GET /files/docs/../a.txt
GET /files/docs/my%20plan.txt
GET /files/b.txt
--- test
given {"files": {"/public/a.txt": "Hello", "/public-old/a.txt": "Old", "/etc/passwd": "root"}}
GET /files/../public-old/a.txt
GET /files/..%2Fpublic-old%2Fa.txt
GET /files/../../../../etc/passwd
GET /files//etc/passwd
GET /files/....//etc/passwd
GET /files/x/./..//a.txt
--- test
given {"files": {"/public/%2e%2e/a.txt": "Odd", "/a.txt": "Outside", "/public/a+b.txt": "Plus", "/public/docs/c.txt": "C"}}
GET /files/%252e%252e/a.txt
GET /files/%2e%2e%2fa.txt
GET /files/a+b.txt
GET /files/../public/docs/c.txt
GET /files/docs
GET /files/constructor
=== A Link That Ends | medium | Security, HTTP
Somebody gets a link to a file that works for a while, without logging in. The server stores nothing about it: the link itself proves that it was made here.

- `POST /links` with `{"file": "a.txt", "seconds": 60}` answers `201` with `{"url": "/files/a.txt?expires=1800000060&signature=…"}`. `expires` is the time when it ends.
- The signature is the HMAC with SHA-256, in hexadecimal, of everything before `&signature=`, such as `/files/a.txt?expires=1800000060`. The key is `"s3cret"`.
- `GET` of such a link answers `200` with `{"file": "a.txt"}`. If the signature is missing or wrong, answer `403`. If it is right, but `now()` is `expires` or later, answer `410`.

`403` and `410` have no body. `expires` and `signature` are always the only parts of a query.
--- notes
Cloud storage does the same under the name *presigned URL*. Any server with the key can check the link, and no database is asked.

Everything that matters has to be signed: if `expires` weren't, anybody could make the link last for ever. And check the signature before the time, so that someone who guesses learns nothing.

What nobody can do is take a single link back. So keep them short, or change the key, which ends all of them.
--- js
const { createHmac, timingSafeEqual } = require('node:crypto');

const sign = text => createHmac('sha256', 's3cret').update(text).digest('hex');

function handle({ method, path, query, body }) {
    if(method === 'POST') {
        const link = `/files/${body.file}?expires=${now() + body.seconds}`;
        return { status: 201, body: { url: `${link}&signature=${sign(link)}` } };
    }
    const expected = Buffer.from(sign(`${path}?expires=${query.expires}`));
    const signature = Buffer.from(query.signature ?? '');
    if(signature.length !== expected.length || !timingSafeEqual(signature, expected)) return { status: 403 };
    if(now() >= Number(query.expires)) return { status: 410 };
    return { status: 200, body: { file: path.slice('/files/'.length) } };
}
--- py
import hashlib, hmac

def sign(text):
    return hmac.new(b"s3cret", text.encode(), hashlib.sha256).hexdigest()

def handle(request):
    path, query, body = request["path"], request["query"], request["body"]
    if request["method"] == "POST":
        link = f"/files/{body['file']}?expires={now() + body['seconds']}"
        return {"status": 201, "body": {"url": f"{link}&signature={sign(link)}"}}
    expected = sign(f"{path}?expires={query.get('expires')}")
    if not hmac.compare_digest(query.get("signature", "").encode(), expected.encode()): return {"status": 403}
    if now() >= int(query["expires"]): return {"status": 410}
    return {"status": 200, "body": {"file": path.removeprefix("/files/")}}
--- trap
sign(`${path}?expires=${query.expires}`) => sign(`${path}?expires=${now() + 60}`)
--- test
POST /links {"file": "a.txt", "seconds": 60} > $url
GET {{url}}
GET {{url}}0
wait 60
GET {{url}}
--- test
POST /links {"file": "a.txt", "seconds": 5}
GET /files/a.txt
GET /files/b.txt?expires=1800000005&signature=HMAC<s3cret;/files/a.txt?expires=1800000005>
--- test
GET /files/a.txt?expires=1900000000&signature=HMAC<s3cret;/files/a.txt?expires=1800000060>
GET /files/a.txt?expires=1800000060&signature=HMAC<s3cret;/files/a.txt?expires=1800000060>
GET /files/a.txt?expires=1800000000&signature=HMAC<s3cret;/files/a.txt?expires=1800000000>
GET /files/a.txt?expires=1800000060&signature=HMAC<other;/files/a.txt?expires=1800000060>
GET /files/a.txt?expires=1800000060
--- test
POST /links {"file": "docs/b.txt", "seconds": 100} > $url:b
POST /links {"file": "c.txt", "seconds": 1} > $url:c
wait 99
GET {{b}}
GET {{c}}
wait 1
GET {{b}}
GET /files/c.txt?expires=1&signature=abc
