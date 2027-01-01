=== A Small List of Notes | easy | REST
Write a server that keeps notes in memory.

| Request | Answer |
|---|---|
| `POST /notes` with `{"text": "…"}` | `201`, the header `Location: /notes/1`, and the note: `{"id": 1, "text": "…"}` |
| `GET /notes` | `200` and a list of all notes, oldest first |
| `GET /notes/1` | `200` and the note |
| `DELETE /notes/1` | `204` without a body |

Numbers start at 1, and are never used again. If there is no such note, or no such address, the answer is `404` without a body.
--- notes
`201` says that something was made, and `Location` where it is now. `204` says that all went well and there is nothing to read. A number that is used again would be dangerous: an old link to note 3 would suddenly show somebody else's note. So the next number comes from a counter, and not from the length of the list.
--- js
let notes = [], last = 0;

function handle({ method, path, body }) {
    const id = Number(path.match(/^\/notes\/(\d+)$/)?.[1]);
    const note = notes.find(note => note.id === id);
    if(path === '/notes' && method === 'GET') return { status: 200, body: notes };
    if(path === '/notes' && method === 'POST') {
        const made = { id: ++last, text: body.text };
        notes.push(made);
        return { status: 201, headers: { Location: `/notes/${made.id}` }, body: made };
    }
    if(note && method === 'GET') return { status: 200, body: note };
    if(note && method === 'DELETE') {
        notes = notes.filter(other => other !== note);
        return { status: 204 };
    }
    return { status: 404 };
}
--- py
import re

notes, last = {}, 0

def handle(request):
    global last
    method, path = request["method"], request["path"]
    if path == "/notes" and method == "GET":
        return {"status": 200, "body": list(notes.values())}
    if path == "/notes" and method == "POST":
        last += 1
        notes[last] = {"id": last, "text": request["body"]["text"]}
        return {"status": 201, "headers": {"Location": f"/notes/{last}"}, "body": notes[last]}
    match = re.fullmatch(r"/notes/(\d+)", path)
    if match and int(match[1]) in notes:
        if method == "GET": return {"status": 200, "body": notes[int(match[1])]}
        if method == "DELETE":
            del notes[int(match[1])]
            return {"status": 204}
    return {"status": 404}
--- trap
++last => notes.length + 1
--- test
POST /notes {"text": "Buy milk"} > Location
GET /notes/1
GET /notes/2
--- test
POST /notes {"text": "a"}
POST /notes {"text": "b"}
DELETE /notes/1
GET /notes
DELETE /notes/1
--- test
GET /notes
POST /notes {"text": "a"}
DELETE /notes/1
POST /notes {"text": "b"} > Location
GET /notes/1
GET /notes/2
GET /notes
--- test
POST /notes {"text": "a"}
POST /notes {"text": "b"}
DELETE /notes/2
POST /notes {"text": "c"} > Location
GET /notes
GET /note
GET /notes/x
DELETE /notes/9
=== Say What Is Wrong | easy | REST, Validation
`POST /users` takes `{"name": …, "email": …, "age": …}`. Check all of it before you answer:

- `name` has to be a text with 1 to 50 characters, not counting spaces at both ends.
- `email` has to be a text with exactly one `@`, and at least one character before and after it.
- `age` may be missing or `null`. Otherwise, it has to be a whole number from 0 to 150, and not a text.

If all is right, answer `201` with `name` (without spaces at both ends), `email` and `age`, which is `null` if it is missing. Leave out everything else that was sent.

Otherwise, answer `422` with `{"errors": {…}}`, which has **every** field that is wrong: `"required"` if it is missing or `null`, and `"invalid"` if it is something else. If the body is missing or not an object, answer `400` without a body.
--- notes
Somebody who fills in a form wants to see all mistakes at once, and not one after each try. `400` stands for a request that can't be understood, `422` for one that is understood and makes no sense.

Never store the body as it came. Otherwise, somebody adds `"isAdmin": true`, and it ends up in the database. This is called mass assignment.

In Python, `True` is also a whole number: `isinstance(True, int)` is true.
--- js
function handle({ method, path, body }) {
    if(method !== 'POST' || path !== '/users') return { status: 404 };
    if(!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400 };
    const checks = {
        name: value => typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 50,
        email: value => typeof value === 'string' && /^[^@]+@[^@]+$/.test(value),
        age: value => Number.isInteger(value) && value >= 0 && value <= 150
    };
    const errors = {};
    for(const [field, isRight] of Object.entries(checks)) {
        const value = body[field] ?? null;
        if(value === null) {
            if(field !== 'age') errors[field] = 'required';
        } else if(!isRight(value)) errors[field] = 'invalid';
    }
    if(Object.keys(errors).length > 0) return { status: 422, body: { errors } };
    return { status: 201, body: { name: body.name.trim(), email: body.email, age: body.age ?? null } };
}
--- py
import re

CHECKS = {
    "name": lambda value: isinstance(value, str) and 1 <= len(value.strip()) <= 50,
    "email": lambda value: isinstance(value, str) and re.fullmatch(r"[^@]+@[^@]+", value),
    "age": lambda value: type(value) is int and 0 <= value <= 150,
}

def handle(request):
    body = request["body"]
    if request["method"] != "POST" or request["path"] != "/users": return {"status": 404}
    if not isinstance(body, dict): return {"status": 400}
    errors = {}
    for field, is_right in CHECKS.items():
        value = body.get(field)
        if value is None:
            if field != "age": errors[field] = "required"
        elif not is_right(value): errors[field] = "invalid"
    if errors: return {"status": 422, "body": {"errors": errors}}
    return {"status": 201, "body": {"name": body["name"].strip(), "email": body["email"], "age": body.get("age")}}
--- trap
Number.isInteger(value) => Number.isInteger(Number(value))
--- test
POST /users {"name": " Ada ", "email": "ada@example.com", "age": 36}
POST /users {"name": "", "email": "ada"}
--- test
POST /users {"name": "Ada", "email": "ada@example.com", "isAdmin": true}
POST /users {"age": "36"}
POST /users
--- test
POST /users {"name": "   ", "email": "a@b@c", "age": 151}
POST /users {"name": 5, "email": null, "age": 1.5}
POST /users {"name": "Bo", "email": "@b", "age": true}
POST /users {"name": "Bo", "email": "b@", "age": -1}
POST /users {"name": "Bo", "email": "b@c", "age": 0}
--- test
POST /users [1, 2]
POST /users "Ada"
POST /users {}
POST /users {"name": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "email": "a@b", "age": null}
POST /users {"name": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "email": ["a@b"], "age": 150}
=== This Address, but Not Like That | easy | REST, HTTP
A server has two kinds of addresses: `/books` takes `GET` and `POST`, and `/books/` with a number, such as `/books/12`, takes `GET`, `PUT` and `DELETE`. What they do isn't built yet, so all of them answer `200` with `{"ok": true}`.

- An address that doesn't exist gets `404`.
- An address that exists, with a method that it doesn't take, gets `405`. The header `Allow` lists what it takes.
- `OPTIONS` gets `204` with the same `Allow`, at each address that exists.
- `HEAD` is allowed wherever `GET` is, and gets the status of `GET` without a body.

`Allow` has all methods in alphabetical order, also `HEAD` and `OPTIONS`, such as `GET, HEAD, OPTIONS, POST`.
--- notes
`404` says "there is nothing here", `405` says "there is, but not like that". Without `Allow`, a `405` is only half an answer, and the standard asks for it.

It pays to look for the address first, and for the method after that. With one list of both together, the two cases can't be told apart any more. Every framework has such a table inside.
--- js
const ROUTES = [
    [/^\/books$/, ['GET', 'POST']],
    [/^\/books\/\d+$/, ['GET', 'PUT', 'DELETE']]
];

function handle({ method, path }) {
    const methods = ROUTES.find(([pattern]) => pattern.test(path))?.[1];
    if(!methods) return { status: 404 };
    const headers = { Allow: [...methods, 'HEAD', 'OPTIONS'].sort().join(', ') };
    if(method === 'OPTIONS') return { status: 204, headers };
    if(!methods.includes(method === 'HEAD' ? 'GET' : method)) return { status: 405, headers };
    return { status: 200, body: method === 'HEAD' ? undefined : { ok: true } };
}
--- py
import re

ROUTES = [(r"/books", ["GET", "POST"]), (r"/books/\d+", ["GET", "PUT", "DELETE"])]

def handle(request):
    methods = next((methods for pattern, methods in ROUTES if re.fullmatch(pattern, request["path"])), None)
    if not methods: return {"status": 404}
    method = request["method"]
    headers = {"Allow": ", ".join(sorted([*methods, "HEAD", "OPTIONS"]))}
    if method == "OPTIONS": return {"status": 204, "headers": headers}
    if ("GET" if method == "HEAD" else method) not in methods: return {"status": 405, "headers": headers}
    return {"status": 200, "body": None if method == "HEAD" else {"ok": True}}
--- trap
status: 405, headers => status: 404
--- test
GET /books
DELETE /books > Allow
GET /shelves > Allow
--- test
OPTIONS /books/12 > Allow
POST /books/12 > Allow
HEAD /books
--- test
PATCH /books > Allow
PUT /books/7
DELETE /books/7
GET /books/abc
OPTIONS /books > Allow
--- test
HEAD /books/3
HEAD /nothing
OPTIONS /nothing > Allow
PUT /books > Allow
GET /books/3?full=yes
GET /books/3/pages
=== Page After Page | easy | REST, Pagination
`GET /items` answers with one page of `given.items`, a list that each test sets. The query can have `page`, which starts at 1 and is 1 if it is missing, and `size`, which is 10 if it is missing.

Answer `200` with `{"items": […], "page": 1, "size": 10, "total": 25, "pages": 3}`, where `total` is the number of all items, and `pages` that of all pages, which is 0 if there are no items. A page after the last one has no items, and is no mistake.

Nobody gets more than 50 at once: a larger `size` counts as 50. If `page` or `size` is not a whole number of at least 1, written only with digits, answer `400` without a body.
--- notes
The limit protects the server: without it, `?size=100000000` is the simplest way to bring it down. Lowering the number in silence is friendly, as long as the answer says which `size` was used.

What comes from a query is always a text. In JavaScript, `Number('')` is 0 and `Number('1e3')` is 1000, so check the text before you turn it into a number.

With a database, this is `LIMIT` and `OFFSET`. It gets slow for late pages, because the rows before them are read, too.
--- js
const toNumber = (text, missing) => text === undefined ? missing : /^\d+$/.test(text) ? Number(text) : 0;

function handle({ path, query }) {
    if(path !== '/items') return { status: 404 };
    const page = toNumber(query.page, 1), size = Math.min(toNumber(query.size, 10), 50);
    if(page < 1 || size < 1) return { status: 400 };
    const total = given.items.length;
    return { status: 200, body: { items: given.items.slice((page - 1) * size, page * size), page, size, total, pages: Math.ceil(total / size) } };
}
--- py
import re

def to_number(text):
    return int(text) if re.fullmatch("[0-9]+", text) else 0

def handle(request):
    if request["path"] != "/items": return {"status": 404}
    page = to_number(request["query"].get("page", "1"))
    size = min(to_number(request["query"].get("size", "10")), 50)
    if page < 1 or size < 1: return {"status": 400}
    total = len(given["items"])
    return {"status": 200, "body": {
        "items": given["items"][(page - 1) * size:page * size], "page": page, "size": size,
        "total": total, "pages": (total + size - 1) // size,
    }}
--- trap
Math.ceil(total / size) => Math.floor(total / size) + 1
--- test
given {"items": ["a", "b", "c", "d", "e"]}
GET /items?page=2&size=2
GET /items?page=3&size=2
--- test
given {"items": ["a", "b", "c"]}
GET /items
GET /items?page=0
GET /items?size=x
GET /items?page=7
--- test
given {"items": []}
GET /items
GET /items?size=
GET /items?page=-1
GET /items?page=1.5
--- test
given {"items": [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52]}
GET /items
GET /items?size=1000&page=2
GET /items?size=26&page=2
GET /items?size=1e1
GET /items?size=0
=== A Place to Go On From | medium | REST, Pagination
Posts are shown newest first, and people scroll while others write and delete. With numbered pages, they would see posts twice or miss some. So use a cursor.

- `POST /posts` with `{"text": "…"}` answers `201` with `{"id": 1, "text": "…"}`. Ids start at 1 and grow.
- `DELETE /posts/1` answers `204`, or `404` if it isn't there.
- `GET /posts?limit=2` answers `200` with `{"posts": […], "next": …}`: the newest ones, at most `limit`, which is 10 if it is missing. `next` is the cursor, a number, or `null` if nothing is left.
- `GET /posts?limit=2&after=` with that cursor goes on from there. This has to work even if the last post of the page before was deleted.

Use the id of the last post on a page as its cursor.
--- notes
The cursor says "everything older than this", and not "everything from place 20". New posts at the top don't move anything, and it doesn't matter whether the post of the cursor still exists, because only its id is compared.

To know whether something is left, take one more than asked for, and don't show it. In SQL: `WHERE id < ? ORDER BY id DESC LIMIT 11`. With an index, this is as fast for the last page as for the first. The price is that nobody can jump to page 17.

Real APIs often turn the cursor into a text that nobody can read, so that it can change later.
--- js
let posts = [], last = 0; // newest first

function handle({ method, path, query, body }) {
    if(path === '/posts' && method === 'POST') {
        posts.unshift({ id: ++last, text: body.text });
        return { status: 201, body: posts[0] };
    }
    if(path === '/posts' && method === 'GET') {
        const limit = Number(query.limit ?? 10);
        const found = posts.filter(({ id }) => id < Number(query.after ?? Infinity)).slice(0, limit + 1);
        const page = found.slice(0, limit);
        return { status: 200, body: { posts: page, next: found.length > limit ? page.at(-1).id : null } };
    }
    const id = Number(path.match(/^\/posts\/(\d+)$/)?.[1]);
    if(method !== 'DELETE' || !posts.some(post => post.id === id)) return { status: 404 };
    posts = posts.filter(post => post.id !== id);
    return { status: 204 };
}
--- py
import re

posts, last = {}, 0

def handle(request):
    global last
    method, path, query = request["method"], request["path"], request["query"]
    if (method, path) == ("POST", "/posts"):
        last += 1
        posts[last] = {"id": last, "text": request["body"]["text"]}
        return {"status": 201, "body": posts[last]}
    if (method, path) == ("GET", "/posts"):
        limit = int(query.get("limit", 10))
        after = int(query["after"]) if "after" in query else float("inf")
        found = [posts[id] for id in sorted(posts, reverse=True) if id < after][:limit + 1]
        page = found[:limit]
        return {"status": 200, "body": {"posts": page, "next": page[-1]["id"] if len(found) > limit else None}}
    match = re.fullmatch(r"/posts/(\d+)", path)
    if method == "DELETE" and match and posts.pop(int(match[1]), None): return {"status": 204}
    return {"status": 404}
--- trap
posts.filter(({ id }) => id < Number(query.after ?? Infinity)) => posts.slice(query.after ? posts.findIndex(({ id }) => id === Number(query.after)) + 1 : 0)
--- test
POST /posts {"text": "a"}
POST /posts {"text": "b"}
POST /posts {"text": "c"}
GET /posts?limit=2
GET /posts?limit=2&after=2
--- test
POST /posts {"text": "a"}
POST /posts {"text": "b"}
POST /posts {"text": "c"}
GET /posts?limit=1
POST /posts {"text": "d"}
DELETE /posts/3
GET /posts?limit=1&after=3
--- test
GET /posts
POST /posts {"text": "a"}
POST /posts {"text": "b"}
GET /posts?limit=2
DELETE /posts/1
DELETE /posts/1
GET /posts?limit=1
--- test
POST /posts {"text": "a"}
POST /posts {"text": "b"}
POST /posts {"text": "c"}
POST /posts {"text": "d"}
POST /posts {"text": "e"}
GET /posts?limit=2
DELETE /posts/4
DELETE /posts/3
GET /posts?limit=2&after=4
DELETE /posts/2
DELETE /posts/1
GET /posts?limit=2&after=3
GET /posts
=== Change Only a Part | medium | REST, Recursion
`GET /settings` answers `200` with the settings, an object that is `{}` at the beginning.

- `PUT /settings` replaces all of it by the body.
- `PATCH /settings` changes only what the body has, as a *merge patch*: a field with `null` is removed, a field with an object is merged with the object that is there, in the same way, and any other value replaces the old one. Lists are replaced as a whole.

Both answer `200` with the new settings. If the body is missing or not an object, answer `400` without a body, and change nothing.

If a patch has an object where there is none yet, start with an empty one. So `null` is never stored by a patch, however deep it is.
--- paper
[JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396) (RFC 7396)
--- notes
The same function does all levels: merging two objects means to go through the fields of the patch. The case that is often forgotten is an object in the patch without one in the settings. Copying it would store its `null` fields.

A merge patch can't set a field to `null`, and can't change one item of a list. For that, there is JSON Patch (RFC 6902), with a list of operations.
--- js
let settings = {};

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function merge(old, patch) {
    if(!isObject(patch)) return patch;
    const merged = isObject(old) ? { ...old } : {};
    for(const [field, value] of Object.entries(patch)) {
        if(value === null) delete merged[field];
        else merged[field] = merge(merged[field], value);
    }
    return merged;
}

function handle({ method, body }) {
    if(method === 'GET') return { status: 200, body: settings };
    if(!isObject(body)) return { status: 400 };
    settings = method === 'PUT' ? body : merge(settings, body);
    return { status: 200, body: settings };
}
--- py
settings = {}

def merge(old, patch):
    if not isinstance(patch, dict): return patch
    merged = dict(old) if isinstance(old, dict) else {}
    for field, value in patch.items():
        if value is None: merged.pop(field, None)
        else: merged[field] = merge(merged.get(field), value)
    return merged

def handle(request):
    global settings
    body = request["body"]
    if request["method"] != "GET":
        if not isinstance(body, dict): return {"status": 400}
        settings = body if request["method"] == "PUT" else merge(settings, body)
    return {"status": 200, "body": settings}
--- trap
merge(merged[field], value) => (isObject(merged[field]) ? merge(merged[field], value) : value)
--- test
PUT /settings {"theme": "dark", "editor": {"size": 14, "tabs": 4}}
PATCH /settings {"editor": {"size": 16}}
PATCH /settings {"theme": null}
--- test
PATCH /settings {"a": {"b": null, "c": 1}}
PATCH /settings {"a": [1, 2]}
PATCH /settings [1]
GET /settings
--- test
GET /settings
PUT /settings {"a": null}
PATCH /settings {"b": {"c": {"d": null}}}
PATCH /settings {"b": {"c": {"d": 0, "e": false, "f": ""}}}
PATCH /settings {"b": {"c": null}}
PATCH /settings
--- test
PUT /settings {"list": [1, {"x": 1}], "deep": {"one": {"two": 2, "three": 3}}}
PATCH /settings {"list": [{"x": null}]}
PATCH /settings {"deep": {"one": {"two": null}, "four": 4}}
PATCH /settings {"deep": "gone", "nothing": null}
PATCH /settings {"deep": {"again": true}}
PATCH /settings {}
=== Nothing New Since Then | medium | HTTP, Caching
`GET /page` answers `200` with `{"text": "…"}`, which is `""` at the beginning. Each version has an `ETag`, which is its number in quotation marks: `"1"` at the beginning.

`PUT /page` with `{"text": "…"}` stores a new text and answers `200` with the same things as `GET`. The version only grows by 1 if the text is really another one.

A browser that has a version already sends its tag in `If-None-Match`. If the page still has it, answer `304` without a body, with the `ETag`. The header can have several tags with `, ` between them. A tag can begin with `W/`, which doesn't matter here. And `*` stands for any version.
--- notes
The answer `304` is tiny, however large the page is. The browser shows what it has.

Compare whole tags, and not whether the header contains a text: `"1"` is a part of `"11"` only without its quotation marks, but a tag can have any characters. `W/` stands for a weak tag, which means "the same for a reader, if not in every byte". For `If-None-Match`, the standard says to compare without it.

Often, the tag is a hash of what is sent. That needs no numbers, but the page has to be made before the server knows that nobody needs it.
--- js
let text = '', version = 1;

function handle({ method, headers, body }) {
    if(method === 'PUT' && body.text !== text) {
        text = body.text;
        version++;
    }
    const tag = `"${version}"`;
    const known = (headers['if-none-match'] ?? '').split(',').map(part => part.trim().replace(/^W\//, ''));
    if(method === 'GET' && (known.includes(tag) || known.includes('*'))) return { status: 304, headers: { ETag: tag } };
    return { status: 200, headers: { ETag: tag }, body: { text } };
}
--- py
import re

text, version = "", 1

def handle(request):
    global text, version
    if request["method"] == "PUT" and request["body"]["text"] != text:
        text = request["body"]["text"]
        version += 1
    tag = f'"{version}"'
    known = [re.sub("^W/", "", part.strip()) for part in request["headers"].get("if-none-match", "").split(",")]
    if request["method"] == "GET" and (tag in known or "*" in known):
        return {"status": 304, "headers": {"ETag": tag}}
    return {"status": 200, "headers": {"ETag": tag}, "body": {"text": text}}
--- trap
known.includes(tag) => headers['if-none-match'] === tag
--- test
GET /page > ETag
GET /page | If-None-Match: "1" > ETag
PUT /page {"text": "Hello"} > ETag
GET /page | If-None-Match: "1" > ETag
--- test
PUT /page {"text": ""} > ETag
GET /page | If-None-Match: "7", "1" > ETag
GET /page | If-None-Match: W/"1" > ETag
--- test
PUT /page {"text": "a"} > ETag
PUT /page {"text": "a"} > ETag
GET /page | If-None-Match: * > ETag
GET /page | If-None-Match: 2 > ETag
GET /page | If-None-Match: "22", "12" > ETag
--- test
PUT /page {"text": "a"}
PUT /page {"text": "b"}
GET /page | If-None-Match: W/"1", W/"3" > ETag
PUT /page {"text": "c"} | If-None-Match: "3" > ETag
GET /page | If-None-Match: "3" > ETag
=== Two People, One Document | medium | HTTP, Concurrency
Ada and Bo open the same document, and both save it. Whoever saves last should not wipe out what the other one wrote without knowing.

`GET /document` answers `200` with `{"text": "…"}` and the header `ETag`: the number of the version in quotation marks. At the beginning, this is `"1"`, with an empty text.

`PUT /document` with `{"text": "…"}` needs the header `If-Match` with the tag that somebody has seen:

- If it is the current one, store the text, which makes the next version. Answer `200` with the text and the new `ETag`, also if the text is the same as before.
- If it is another one, change nothing. Answer `412` with the current text and its `ETag`, so that the page can show both.
- If the header is missing, answer `428` without a body.
--- notes
This is optimistic locking: nobody has to wait, and a conflict is found when saving. `412` means that a condition of the request isn't met, and `428` that the server asks for one.

Without the last rule, an old program that knows nothing of it would still wipe out changes. In a database, it is one statement: `UPDATE documents SET text = ?, version = version + 1 WHERE id = ? AND version = ?`. If it changed no row, somebody was faster. To read the version first and to write after that would leave a gap between the two.
--- js
let text = '', version = 1;

function handle({ method, headers, body }) {
    const show = status => ({ status, headers: { ETag: `"${version}"` }, body: { text } });
    if(method === 'GET') return show(200);
    if(!headers['if-match']) return { status: 428 };
    if(headers['if-match'] !== `"${version}"`) return show(412);
    text = body.text;
    version++;
    return show(200);
}
--- py
text, version = "", 1

def handle(request):
    global text, version
    show = lambda status: {"status": status, "headers": {"ETag": f'"{version}"'}, "body": {"text": text}}
    if request["method"] == "GET": return show(200)
    seen = request["headers"].get("if-match")
    if not seen: return {"status": 428}
    if seen != f'"{version}"': return show(412)
    text = request["body"]["text"]
    version += 1
    return show(200)
--- trap
if(!headers['if-match']) return { status: 428 }; =>
--- test
GET /document > ETag
PUT /document {"text": "From Ada"} | If-Match: "1" > ETag
PUT /document {"text": "From Bo"} | If-Match: "1" > ETag
--- test
PUT /document {"text": "Hello"}
GET /document > ETag
PUT /document {"text": ""} | If-Match: "1" > ETag
--- test
PUT /document {"text": "a"} | If-Match: "1" > ETag
PUT /document {"text": "b"} | If-Match: "2" > ETag
PUT /document {"text": "c"} | If-Match: "1" > ETag
PUT /document {"text": "c"} | If-Match: "3" > ETag
GET /document > ETag
--- test
PUT /document {"text": "a"} | If-Match: "2" > ETag
PUT /document {"text": "a"} | If-Match: 1 > ETag
PUT /document {"text": "a"} | If-Match: "1"
PUT /document {"text": "b"}
GET /document > ETag
=== Some of Them Worked | medium | REST, Validation
`POST /products/batch` adds several products at once: `{"products": [{"code": "A1", "price": 5}, …]}`.

- If `products` is missing, not a list or empty, answer `400`. If it has more than 5, answer `413`. Both have no body, and nothing is added.
- Otherwise, answer `207` with a result for each, in the same order: `{"results": [{"status": 201, "code": "A1"}, …]}`.

The `status` of a product is `422` if its `code` is not a text with at least one character, or its `price` is not a whole number of at least 0. It is `409` if the code exists already, also because of an earlier one in the same batch. Otherwise it is `201`, and the product is added. `code` is what was sent, or `null` if there was none.

`GET /products` answers `200` with all products as `{"A1": 5, …}`.
--- notes
One bad line shouldn't stop 99 good ones, but the sender has to know which one it was. That is what `207` is for: each item has its own status, and the status of the whole only says "read on". Whoever only checks for a number between 200 and 299 misses it, so some APIs answer `200` with a list of errors, or refuse the whole batch. All are fine, if it is written down.

The limit belongs to it: a batch of a million is one request to a rate limit, and a lot of work for the server.
--- js
const products = {};

function add(product) {
    const { code = null, price } = product ?? {};
    if(typeof code !== 'string' || !code || !Number.isInteger(price) || price < 0) return { status: 422, code };
    if(Object.hasOwn(products, code)) return { status: 409, code };
    products[code] = price;
    return { status: 201, code };
}

function handle({ method, body }) {
    if(method === 'GET') return { status: 200, body: products };
    const list = body?.products;
    if(!Array.isArray(list) || list.length === 0) return { status: 400 };
    if(list.length > 5) return { status: 413 };
    return { status: 207, body: { results: list.map(add) } };
}
--- py
products = {}

def add(product):
    code, price = (product or {}).get("code"), (product or {}).get("price")
    if not isinstance(code, str) or not code or type(price) is not int or price < 0: return {"status": 422, "code": code}
    if code in products: return {"status": 409, "code": code}
    products[code] = price
    return {"status": 201, "code": code}

def handle(request):
    if request["method"] == "GET": return {"status": 200, "body": products}
    items = (request["body"] or {}).get("products")
    if not isinstance(items, list) or not items: return {"status": 400}
    if len(items) > 5: return {"status": 413}
    return {"status": 207, "body": {"results": [add(item) for item in items]}}
--- trap
Object.hasOwn(products, code) => products[code]
--- test
POST /products/batch {"products": [{"code": "A1", "price": 5}, {"code": "B2"}, {"code": "A1", "price": 7}]}
GET /products
--- test
POST /products/batch {"products": []}
POST /products/batch {"products": [{"price": 1}, {"code": "", "price": 1}]}
GET /products
--- test
POST /products/batch {"products": [{"code": "free", "price": 0}]}
POST /products/batch {"products": [{"code": "free", "price": 3}, {"code": "x", "price": -1}, {"code": "y", "price": 1.5}, {"code": "z", "price": "4"}, {"code": "ok", "price": 4}]}
GET /products
--- test
POST /products/batch {"products": [{"code": "1", "price": 1}, {"code": "2", "price": 1}, {"code": "3", "price": 1}, {"code": "4", "price": 1}, {"code": "5", "price": 1}, {"code": "6", "price": 1}]}
GET /products
POST /products/batch {}
POST /products/batch
POST /products/batch {"products": "A1"}
POST /products/batch {"products": [null, {"code": 7, "price": 7}]}
=== May This Page Ask? | medium | HTTP, Security
A browser only lets a page read answers of another server if that server allows it (CORS). The addresses in `given.origins` are allowed, such as `https://shop.example`.

- Before some requests, the browser asks with `OPTIONS` and the header `Access-Control-Request-Method`. If its `Origin` is allowed, answer `204` with `Access-Control-Allow-Origin` (that origin), `Access-Control-Allow-Methods: GET, PUT` and `Access-Control-Max-Age: 600`.
- All other requests get `200` with `{"stock": 3}`. If there is an `Origin` that is allowed, add `Access-Control-Allow-Origin` with it.
- If the origin is not allowed, leave these headers out. The status stays the same.

Every answer needs `Vary: Origin`.
--- notes
The origin has to be **equal** to one of the list. To check whether it begins or ends like one lets in `https://shop.example.evil.example`.

CORS doesn't protect the server: the request with `200` was carried out, and only the page can't read the answer. Without a browser, nobody cares at all. So it replaces no login.

`Vary: Origin` tells caches that the answer depends on this header. Without it, a cache could send one page the answer that was made for another.
--- js
function handle({ method, headers: { origin, 'access-control-request-method': wanted } }) {
    const headers = { Vary: 'Origin' };
    if(given.origins.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
    if(method !== 'OPTIONS' || !wanted) return { status: 200, headers, body: { stock: 3 } };
    if(headers['Access-Control-Allow-Origin']) Object.assign(headers, { 'Access-Control-Allow-Methods': 'GET, PUT', 'Access-Control-Max-Age': '600' });
    return { status: 204, headers };
}
--- py
def handle(request):
    origin = request["headers"].get("origin")
    headers = {"Vary": "Origin"}
    allowed = origin in given["origins"]
    if allowed: headers["Access-Control-Allow-Origin"] = origin
    if request["method"] != "OPTIONS" or "access-control-request-method" not in request["headers"]:
        return {"status": 200, "headers": headers, "body": {"stock": 3}}
    if allowed: headers.update({"Access-Control-Allow-Methods": "GET, PUT", "Access-Control-Max-Age": "600"})
    return {"status": 204, "headers": headers}
--- trap
given.origins.includes(origin) => given.origins.some(allowed => origin?.startsWith(allowed))
--- test
given {"origins": ["https://shop.example"]}
GET /stock | Origin: https://shop.example > Access-Control-Allow-Origin, Vary
GET /stock | Origin: https://evil.example > Access-Control-Allow-Origin, Vary
--- test
given {"origins": ["https://shop.example"]}
OPTIONS /stock | Origin: https://shop.example; Access-Control-Request-Method: PUT > Access-Control-Allow-Origin, Access-Control-Allow-Methods, Access-Control-Max-Age
GET /stock > Access-Control-Allow-Origin, Vary
--- test
given {"origins": ["https://shop.example", "http://localhost:3000"]}
GET /stock | Origin: https://shop.example.evil.example > Access-Control-Allow-Origin
GET /stock | Origin: http://localhost:3000 > Access-Control-Allow-Origin
GET /stock | Origin: http://localhost:30001 > Access-Control-Allow-Origin
GET /stock | Origin: http://shop.example > Access-Control-Allow-Origin
--- test
given {"origins": ["https://a.example"]}
OPTIONS /stock | Origin: https://b.example; Access-Control-Request-Method: GET > Access-Control-Allow-Origin, Access-Control-Allow-Methods, Vary
OPTIONS /stock | Origin: https://a.example > Access-Control-Allow-Origin, Access-Control-Allow-Methods
GET /stock | Origin: null > Access-Control-Allow-Origin, Vary
PUT /stock {"stock": 1} | Origin: https://a.example > Access-Control-Allow-Origin
