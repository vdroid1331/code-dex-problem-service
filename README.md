# CodeDex problem service

Stores the problems, with their starter code, driver code and test cases (Express, MongoDB). [codedex-infra](https://github.com/vdroid1331/codedex-infra) explains how to run it with the other services.

## Run it

You need Node.js 24 and MongoDB. For the admin panel, also Redis, the other services and the [auth service](https://github.com/vdroid1331/codedex-auth-service).

    npm install
    cp .env.example .env
    npm run seed
    npm run dev

Fill in `INTERNAL_API_KEY` in `.env` first. The submission service and the evaluator sign short-lived tokens with the same key to read driver code and hidden tests from `/internal`, which the gateway doesn't expose. `npm run lint` checks the code, and `GET /health` tells whether MongoDB can be reached. `npm test` skips the tests that need MongoDB unless it gets a database **that it may empty**:

    TEST_DB_URL=mongodb://127.0.0.1:27017/codedex_problems_test npm test

## Sample problems

    npm run seed
    npm run seed:check

`seed` adds the 13 problems in `scripts/problems`, and a study plan with all of them. `seed:check` submits their reference solutions in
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

Everyone can read published problems. Archived ones can still be opened, but aren't listed and take no code. Everything
else is below `/api/v1/admin/problems` and needs an access token in `Authorization: Bearer …`:

| Permission | Allows |
|---|---|
| `problem:create` | New problems. The user becomes the author |
| `problem:update:own` | Changing them, and asking for a review |
| `problem:update:any` | The same for problems of others |
| `problem:publish` | Publishing a version |
| `problem:archive` | Archiving. Nothing is ever deleted, because submissions refer to problems |

## Changing problems

- **Versions:** each change makes a new version, and old ones never change. Users see the published one until another is
  published. Restoring an old version makes a new one with its contents.
- **Changes at the same time:** a change names the version it started from in `baseVersion`. If there is a newer one, the
  answer is 409, so nobody overwrites the work of others.
- **Checks:** `POST /:id/check` lets the evaluator run the reference solutions. A version can only be published once they
  were accepted in every language. Changing only the text keeps that result.
- **Tests:** one by one, or as a ZIP with `1.in` and `1.out` (or `1.ans`), `2.in` and so on. "sample" in a name makes a test
  visible to users. All tests of a problem can have 10 MB. `POST /:id/outputs` fills in the outputs with a reference solution.
- Every change is written to the audit log of the auth service first, and doesn't happen if that fails.

## Listing problems

`GET /api/v1/problems?page=1&limit=20` returns the `_id`, `slug`, `title` and `difficulty` of each problem,
and a `pagination` object with `page`, `limit`, `total` and `totalPages`. `limit` can be up to 100.

These narrow the list, and can be combined:

- `search`: part of the title, in any case
- `difficulty`: `easy`, `medium` or `hard`
- `tag`: one of the tags from `GET /api/v1/problems/tags`
- `ids`: up to 100 ids, separated by commas
- `progress`: `solved`, `attempted` or `todo`. Needs an access token
- `bookmarked`: `true` for the user's bookmarks. Needs an access token

With an access token, each problem also has the user's `progress`. It comes from the submission service. Without that service the list still works, but has no `progress`.

`GET /api/v1/problems/solved-counts/:userId` returns how many problems of each difficulty there are, and how many the user has solved.

`GET /api/v1/problems/:id` takes an id or a slug, such as `two-sum`. It returns everything about one problem, except its hidden tests.

## Practicing

Below `/api/v1`. What a user keeps is only for them:

| Route | What it does |
|---|---|
| `GET /daily` | The problem of the day, the same for everyone, from midnight to midnight UTC |
| `GET /my-problems/:id`, `PUT /my-problems/:id/note`, `/bookmark` | The user's note and bookmark for a problem |
| `GET /my-notes` | Problems with notes, the last changed first, in pages |
| `GET /lists` | Lists in pages. `kind` is `curated`, `public` or `mine`, and `search` looks at titles. With `problemId`, each says whether it has that problem |
| `POST /lists`, `GET`, `PUT`, `DELETE /lists/:id` | One list, with its problems in pages |
| `PUT`, `DELETE /lists/:id/problems/:problemId` | Adds or removes one problem |
| `PUT /lists/:id/curated` | Recommends a public list. Needs `problem:publish` |
| `PUT /lists/:id/hidden` | Hides a public list. Needs `discussion:moderate` |

- **Daily problem:** the first request of a day picks the one that wasn't used for the longest time. If two requests come at once, the date as a unique id lets only one of them win.
- **Lists:** items can have a section, such as "Week 1", which makes a list a study plan. A private list answers 404 to others. If its owner changes a recommended list, it has to be recommended again. What admins and moderators do with lists is written to the audit log.

Images in a `description` that are saved in `data/images` have addresses like `/images/two-sum-1.png`,
which are on this service.
