Code Dex Problem Service




----------------------------


## How routing is working in the project

 - /api/v1/problems/ping
    - because the route starts with /api
        /api      -> /v1      -> /problems     -> /ping
        apiRouter -> v1Router -> problemRouter -> problemController -> service layer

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
