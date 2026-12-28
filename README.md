# CodeDex problem service

Stores the problems, with their starter code, driver code and test cases (Express, MongoDB). [codedex-infra](https://github.com/vdroid1331/codedex-infra) explains how to run it with the other services.

## Run it

You need Node.js 24 and MongoDB.

    npm install
    cp .env.example .env
    npm run seed
    npm run dev

Fill in `INTERNAL_API_KEY` in `.env` first. The submission service uses the same key to read hidden tests from `/internal`, which the gateway doesn't expose. `npm test` and `npm run lint` check the code, and `GET /health` tells whether MongoDB can be reached.

## Sample problems

    npm run seed
    npm run seed:check

`seed` adds the 10 problems in `scripts/problems`. `seed:check` submits their reference solutions in
every language, which all have to be accepted. For that, all services have to be running.

## Listing problems

`GET /api/v1/problems?page=1&limit=20` returns the `_id`, `slug`, `title` and `difficulty` of each problem,
and a `pagination` object with `page`, `limit`, `total` and `totalPages`. `limit` can be up to 100.

These narrow the list, and can be combined:

- `search`: part of the title, in any case
- `difficulty`: `easy`, `medium` or `hard`
- `tag`: one of the tags from `GET /api/v1/problems/tags`

`GET /api/v1/problems/:id` takes an id or a slug, such as `two-sum`. It returns everything about one problem, except its hidden tests.

Images in a `description` that are saved in `data/images` have addresses like `/images/two-sum-1.png`,
which are on this service.
