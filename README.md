# CodeDex problem service

Stores the problems, with their starter code, driver code and test cases (Express, MongoDB). [codedex-infra](https://github.com/vdroid1331/codedex-infra) explains how to run it with the other services.

## Run it

You need Node.js 24 and MongoDB. To add or delete problems, also Redis and the [auth service](https://github.com/vdroid1331/codedex-auth-service).

    npm install
    cp .env.example .env
    npm run seed
    npm run dev

Fill in `INTERNAL_API_KEY` in `.env` first. The submission service and the evaluator sign short-lived tokens with the same key to read driver code and hidden tests from `/internal`, which the gateway doesn't expose. `npm test` and `npm run lint` check the code, and `GET /health` tells whether MongoDB can be reached.

## Sample problems

    npm run seed
    npm run seed:check

`seed` adds the 13 problems in `scripts/problems`. `seed:check` submits their reference solutions in
every language, which all have to be accepted. For that, all services have to be running, and `CHECK_TOKEN`
has to be an access token: `npm run --silent cli -- check-token` in the auth service prints one.

## Judging

A problem can say how its answers are compared, in `checker`:

| `checker` | Accepts |
|---|---|
| none, or `{ type: 'exact' }` | The same text. Spaces at the end of lines don't matter |
| `{ type: 'float', tolerance: 1e-6 }` | Numbers that are off by at most `tolerance`, absolute or relative |
| `{ type: 'unordered' }` | The items of a list, or the lines, in any order |
| `{ type: 'custom', code }` | Whatever the Python function `check(input, expected, actual)` in `code` returns `True` for |

A custom checker must return `False` for output it can't read: if it fails, so does the judge. `limits` can have
`timeMs` (100 to 10000) and `memoryMb` (128 to 1024). The last three sample problems show the checkers.

`GET /internal/problems/:id/judging` returns all of this with a `version`, which changes whenever the rest does. The
evaluator keeps the tests until then.

## Permissions

Everyone can read problems. The rest needs an access token in `Authorization: Bearer …`:

| Route | Permission |
|---|---|
| `POST /api/v1/problems` | `problem:create`. The user becomes the author |
| `PUT /api/v1/problems/:id` | `problem:update:any`, or `problem:update:own` for the author. Not implemented yet |
| `DELETE /api/v1/problems/:id` | `problem:archive` |

## Listing problems

`GET /api/v1/problems?page=1&limit=20` returns the `_id`, `slug`, `title` and `difficulty` of each problem,
and a `pagination` object with `page`, `limit`, `total` and `totalPages`. `limit` can be up to 100.

These narrow the list, and can be combined:

- `search`: part of the title, in any case
- `difficulty`: `easy`, `medium` or `hard`
- `tag`: one of the tags from `GET /api/v1/problems/tags`
- `ids`: up to 100 ids, separated by commas
- `progress`: `solved`, `attempted` or `todo`. Needs an access token

With an access token, each problem also has the user's `progress`. It comes from the submission service. Without that service the list still works, but has no `progress`.

`GET /api/v1/problems/solved-counts/:userId` returns how many problems of each difficulty there are, and how many the user has solved.

`GET /api/v1/problems/:id` takes an id or a slug, such as `two-sum`. It returns everything about one problem, except its hidden tests.

Images in a `description` that are saved in `data/images` have addresses like `/images/two-sum-1.png`,
which are on this service.
