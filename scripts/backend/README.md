# Problems about servers

31 problems for backend engineers: requests, data, security, and other services that fail. A solution is a function `handle(request)`, in JavaScript, TypeScript or Python. Texts, tests and solutions are our own. They have the numbers from 17701 on, and `npm run seed` adds them.

The evaluator knows nothing about them. `driver.js` and `driver.py` are the code after a solution: they start a real HTTP server on `127.0.0.1` inside the container, send the requests of the test to it, and print the answers. So neither a network nor another image is needed.

`source/*.md` has one after the other:

    === Title | medium | Security, Another Tag
    What the server has to do.
    --- notes
    How it works. This is the editorial, together with the solutions.
    --- js
    function handle({ method, path, query, headers, body, rawBody }) { … }
    --- py
    def handle(request): …
    --- trap
    isRight(key) => true
    --- test
    POST /notes {"text": "Hi"} | X-User: ada > Location
    GET /notes/1

- **Tests** are at least four. The first two are examples.
- **`trap`** is a typical mistake: the left side in the solution in JavaScript is replaced by the right side, with `\n` for a new line. At least one test has to notice it, or the build fails.
- **`schema`** is SQL for a database in SQLite, which solutions reach as `db`.
- **`js-given`** and **`py-given`** are functions that solutions can call, such as another service that is slow. If they define `report`, tests can show what it returns. If they define `startCount` or `start_count`, it is called before each request.
- **`paper`** is a link to what the problem is from.

## Lines of a test

| Line | What it does |
|---|---|
| `GET /a?b=c {"d": 1} \| Header: x; Other: y > Shown, $token:name` | Sends a request. Of the answer, it prints the status, the body with sorted fields, and the headers after `>`. `$token:name` saves a field of the answer, and prints its name instead |
| `{{name}}` | Anywhere in a request: what was saved |
| `wait 5` | Moves the clock of `now()` by 5 seconds, without waiting |
| `together` | The lines below with two spaces are sent at once, 25 ms apart. Their answers are sorted |
| `given {"a": 1}` | Sets the global variable `given` |
| `sql SELECT …` | Runs it on `db`, and prints the rows |
| `report` | Prints what `report()` returns |

While building, `HMAC<key;text>` becomes a signature with SHA-256, and `JWT<header;payload;key>` a token.

## Build

Then build `problems.json`, which is committed. The answers are what the solution in JavaScript says, and the one in Python has to say the same. Both run in the evaluator's images, which are made when the evaluator starts:

    node scripts/backend/build.js
    node scripts/backend/build.js fuse    # only problems with this in their title: prints their answers, saves nothing

Read the answers before you commit them: a mistake that both solutions make is only found this way. Problems keep their numbers, and new ones get the next. `npm run seed:check` submits all three solutions.
