# CodeDex problem service

Stores the problems, with their starter code, driver code and test cases, and what users write about them (Express, MongoDB). [codedex-infra](https://github.com/vdroid1331/codedex-infra) explains how to run it with the other services.

## Run it

You need Node.js 24 and MongoDB. For the admin panel and notifications, also Redis, the other services and the [auth service](https://github.com/vdroid1331/codedex-auth-service).

    npm install
    cp .env.example .env
    npm run seed
    npm run dev

Fill in `INTERNAL_API_KEY` in `.env` first. The submission service and the evaluator sign short-lived tokens with the same key to read driver code and hidden tests from `/internal`, which the gateway doesn't expose. `npm run lint` checks the code, and `GET /health` tells whether MongoDB can be reached. `npm test` needs Python 3 for the code that makes tests, and skips the tests that need MongoDB unless it gets a database **that it may empty**:

    TEST_DB_URL=mongodb://127.0.0.1:27017/codedex_problems_test npm test

## Sample problems

    npm run seed
    npm run seed:check
    npm run seed:status

`seed:status` says how much of everything is in the database. `make seed-all` in codedex-infra imports all of it at once.

`seed` adds the 39 problems in `scripts/problems`, 25 of them about databases, the 1,615 [questions](#questions) in `scripts/questions`, 655 in Python about machine learning, language processing, maths, data pipelines, applications with language models and work at customers in [`scripts/ml`](scripts/ml/README.md), 20 about tables for data engineers and analysts in [`scripts/tables`](scripts/tables/README.md), 31 about servers in [`scripts/backend`](scripts/backend/README.md), whose tests send requests to the solution, 41 about pages in [`scripts/frontend`](scripts/frontend/README.md), whose tests run in the browser, 100 about the design of classes, the logic of mobile apps and the tools of engineers in [`scripts/design`](scripts/design/README.md), 37 about the design of systems in [`scripts/systems`](scripts/systems/README.md), 74 about behavior in [`scripts/hr`](scripts/hr/README.md), and 46 study plans, seven of them for a role. It also adds the plans of LeetCode, NeetCode and Striver (TUF), and our own for techniques such as sliding windows and union find, in `scripts/plans`, if at least half of their problems are here. For that, import those of LeetCode first, as `scripts/leetcode/README.md` describes: `seed:leetcode` adds the plans, too. `seed:check` submits their reference solutions in
every language, which all have to be accepted. A token is only valid for 15 minutes, and checking all takes longer, so check them in parts: `npm run seed:check -- 1/5`, and so on. For that, all services have to be running, and `CHECK_TOKEN`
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

## Machine learning problems

Their solutions are functions for NumPy or PyTorch, and they have no signature. [`scripts/ml/README.md`](scripts/ml/README.md) explains how to add one, and how to import those of Deep-ML. Those with the tag "Machine Learning", "Data Engineering" or "AI Engineering" are never the problem of the day, and not in interviews. Problems about applications with language models get a fake model with fixed replies, so they need no key and always have the same verdict.

A block ```` ```math ```` in a statement is a formula in LaTeX.

## Design problems

They ask for one class with several methods, and tests call these in an order, as in LeetCode's design problems. What tests can't see is how the code is built. For that, any problem with code can have a `checklist`, which the admin panel edits under "Statement". The page shows it below the editorial. `PUT /api/v1/my-problems/:id/checklist` saves what a user ticks, which only they see.

A block ```` ```mermaid ```` is a diagram. [`scripts/design/README.md`](scripts/design/README.md) explains how to add a problem. Those with the tag "Low-Level Design" or "Design Patterns" are never the problem of the day, and not in interviews.

## Articles, roadmaps, projects and loops

They are files in [`learn`](learn/README.md), read when the service starts, so a change needs a restart but no seeding. A mistake in them, such as an article that doesn't exist, stops the start. Only what a user has read, which steps they know already, and what they checked in a project, is in MongoDB. What they solved comes from the submission service: while that is down, pages show no progress instead of a wrong one.

Most projects are built on the user's own computer. For these, the service keeps the address of their code, which has to begin with `https://`, and never opens it. A finished project can be shown once, as a post with the topic `project`, so comments, votes, reports and hiding work as for all posts. The post has a copy of the addresses, which changes with them.

Projects of the kind `browser` are built on CodeDex, with several files and tests for each milestone. Everything runs in the browser of the user, and the service only keeps the files: up to 200, and 2 MB together. Each save names the version it changed, so a second tab gets a 409 instead of replacing newer files. The tests decide what is done, and as the browser reports that itself, it brings no coins. A post has its own copy of the files, made when it is saved. The solutions never leave the service.

Those of the kind `sandbox` have the same files, but the judge runs them. The submission service asks `GET /internal/projects/:slug/run-info` whether a milestone exists, and the evaluator fetches the saved files and the tests from `GET /internal/projects/:slug/run`. It reports to `POST /internal/projects/:slug/milestones/:id/passed` what has passed, so here nobody can say so by themselves.

Loops are all rounds of an interview, for a role or for a company. For companies, each names its sources and when they were read. `scripts/plans/loopPlans.js` makes a study plan from each loop, "All Rounds: Google SDE 1", and two mixed ones. Each round of them gets its share of the plans that the loop names.

## Questions

A problem has a `kind`: `code`, `choice`, `written` or `page`. The last three have a `question` instead of code and tests, and all else that problems have: tags, lists, notes, comments, versions and the audit log.

| `question.type` | Kind | What is in it |
|---|---|---|
| `options` | `choice` | `options` with `text` and `isRight`. With `hasSeveral`, all of the right ones together are the answer. Without `isShuffled`, they stay in order |
| `number` | `choice` | `answer`, the `tolerance` it may be off by, and a `unit` to show |
| `written` | `written` | A `checklist`. Nobody judges the text: the user compares it with the model answer |
| `design` | `written` | The design of a system, in seven steps. Up to 6 `estimates`, each with a text, its `answer`, `tolerance` and `unit`, and a `checklist`. Only the estimates are checked |
| `page` | `page` | `files` in HTML, CSS and JavaScript that users start with, a `library` (`none` or `react`), a `solution`, a `setup` that runs first, and up to 20 `tests`, each with a `name`, its `code` and the `width` of the window |

`editorial` is the explanation or the model answer. `GET /problems/:id` never has what is right, nor the editorial: the submission service gets them from `/internal/questions/check` after an answer. Options have an id made from their text, and another order for each user, so "B" says nothing to somebody else.

Questions are never the problem of the day and not in contests, and in practice interviews only those of the types `design`, `written` and `page`. They don't count as solved problems in a profile.

### Pages

The tests of a page run in the user's own browser. So `GET /problems/:id` has them, but not the solution, which comes after an answer. The server can't check what the browser says: it only knows which tests there are, and whether all of them are among those that passed. Somebody could cheat, so pages bring no coins and can't be in contests, interviews or timed tests.

### Other numbers for everyone

With a `generator` in its `question`, a problem is made by a program in `src/generators`. The name of the generator, the user and the day are the seed, so everyone has numbers of their own, which stay the same until midnight (IST). Nothing about them is saved: the same seed always gives the same question. What is in the database is an example, which only the admin panel shows. Guests share the same numbers.

`question.day` tells the browser that a question is like this. It sends the day back with the answer, so somebody who starts before midnight can still finish. The submission service keeps the day with the answer, and asks for the question of that day when it is looked at later. A timed test uses the day it began.

A generator gets the random numbers `r`, and returns the text, the right answer, wrong ones, the explanation, and a function that proves the answer in another way. For a number, `number` takes the answer and its unit instead of options:

    q('Two Dice', 'easy', PROB, r => {
        const target = r.int(4, 10);
        …
        return options(text, right, wrong, why, () => countAllCases(target) === hits);
    })

The tests make 300 of each, and find every answer in a second way, for example by counting all cases. A wrong formula doesn't pass, nor does a question with the same option twice.

### Charts

A code block with the language `chart` is drawn as a chart, of the type `bar`, `line` or `pie`:

    ```chart
    { "type": "bar", "title": "Visitors, in thousands", "unit": "", "labels": ["2024", "2025"], "series": [{ "name": "Visitors", "values": [30, 45] }] }
    ```

### Questions that come with CodeDex

`scripts/questions` has the ones that `seed` adds, as JSON or as text, and the generated ones. Text is quicker to write: `# Title`, `easy | Tag, Another Tag`, what is asked, one line for each option with `+` before the right ones, which come first, and `-` before the others, or `= 62 hosts` for a number, and `> ` with the explanation. A case to write about has `* ` before each point of its checklist, and can have several paragraphs of explanation. [LICENSES.md](scripts/questions/LICENSES.md) says which files come from other projects. The admin panel takes the same format:

    { "questions": [{ "title": "Hosts in a subnet", "difficulty": "easy", "tags": ["Networks"], "description": "…",
      "question": { "type": "number", "answer": 62 }, "editorial": "…" }] }

`POST /api/v1/admin/problems/import-questions` takes up to 200 at once. What has a title that exists is skipped, and what lacks something becomes a draft. With `isPublished`, which needs `problem:publish`, the others are published.

## Driver code

A solution is only a method. Around it goes code that reads the arguments, calls the method and prints the answer.
`src/drivers` writes that code, and what users start with, in every language, from a `signature`:

    { "name": "twoSum", "params": [{ "name": "nums", "type": "int[]" }, { "name": "target", "type": "int" }], "returns": "int[]", "sortAnswer": true }

Types are `int`, `long`, `double`, `bool`, `char`, `string`, `ListNode` and `TreeNode`, lists of them, and lists of lists of all but
the last two. `scripts/leetcode/README.md` describes how they are written in tests. In JavaScript and TypeScript, a `long` is a `bigint`.

C has no lists, so there it is as on LeetCode: `int[]` becomes `int* nums, int numsSize`, and `int[][]` becomes `int** grid, int gridSize,
int* gridColSize`. A solution writes the size of the list it returns to `*returnSize`, and those of inner lists to `*returnColumnSizes`.

In Go, the packages that solutions usually need are imported already, and the evaluator adds others. `ListNode` and `TreeNode` there have fields with capital letters, as on LeetCode.

`POST /api/v1/admin/problems/driver-code` answers with the code for a signature, and saves nothing. The admin panel puts it into the
problem, where it can still be changed by hand. For older problems, the signature is read from their code if that was generated.

## SQL problems

They have no signature and no driver code. The input of a test is SQL that makes the tables, and the output is what a solution finds, as CSV with the names of the columns and `NULL` for nothing. Each test gets a new database.

A solution is a query for PostgreSQL or MySQL, or a Pandas function `solve` that takes the tables by their names. For Pandas, the tables are made in SQLite. So if a problem has all three, its inputs can only use SQL that all of them know: `concat` and `WITH RECURSIVE` work, but `||`, `generate_series` and calculating with dates don't. The README of the evaluator says how values are written.

The order of the rows counts, unless the problem has the `unordered` checker.

## Problems about files

They are for Bash, and have no signature. The input of a test is what the file contains, and the output is what a script prints. The code before the solution saves the input as that file: `scriptStart('words.txt')` of codedex-shared makes it. `scripts/problems/bash.js` is an example. Interviews don't ask them.

## Permissions

Everyone can read published problems. Archived ones can still be opened, but aren't listed and take no code. Everything
else is below `/api/v1/admin/problems` and needs an access token in `Authorization: Bearer …`:

| Permission | Allows |
|---|---|
| `problem:create` | New problems. The user becomes the author |
| `problem:update:own` | Changing them, and asking for a review |
| `problem:update:any` | The same for problems of others |
| `problem:publish` | Publishing a version, or reserving it for a contest |
| `problem:archive` | Archiving. Nothing is ever deleted, because submissions refer to problems |

## Changing problems

- **Versions:** each change makes a new version, and old ones never change. Users see the published one until another is
  published. Restoring an old version makes a new one with its contents.
- **Changes at the same time:** a change names the version it started from in `baseVersion`. If there is a newer one, the
  answer is 409, so nobody overwrites the work of others.
- **Checks:** `POST /:id/check` lets the evaluator run the reference solutions. A version can only be published once they
  were accepted in every language. Changing only the text keeps that result.
- **Reserved:** ready for a contest, but a secret: it answers 404 to users, and only the submission service can show it to
  participants. When the contest ends, it is published, and gets its number. What was public once can't be reserved.
- **Tests:** one by one, or as a ZIP with `1.in` and `1.out` (or `1.ans`), `2.in` and so on. "sample" in a name makes a test
  visible to users. All tests of a problem can have 10 MB. `POST /:id/outputs` fills in the outputs with a reference solution.
- **Tests from code:** `POST /:id/tests/generate` takes up to 20 pieces of Python code, which the AI or a person wrote. The
  evaluator runs each one to get an input, then a reference solution to get its output. What works is added in one new
  version. The validation says why the others weren't. With a signature, the code calls `test(...)` with the arguments of the
  method, and `src/drivers/generator.js` checks their types and writes them in the format above. Otherwise it prints the input.
- **Drafts:** `POST /` can take a `draft` with a statement, a signature and a solution in Python. It is a problem like any other.
- Every change is written to the audit log of the auth service first, and doesn't happen if that fails.

## Listing problems

`GET /api/v1/problems?page=1&limit=20` returns the `_id`, `slug`, `title` and `difficulty` of each problem,
and a `pagination` object with `page`, `limit`, `total` and `totalPages`. `limit` can be up to 100.

These narrow the list, and can be combined:

- `search`: part of the title, in any case, or the number: `53`, `#53` or `53. max`. The list is in the order of these numbers. Imported problems have the one on LeetCode, samples start at 10001 (`scripts/problems/numbers.js`), machine learning at 11001, Deep-ML at 12001, questions at 13001 (those that are generated at 14001), design at 17001, tables at 17601, servers at 17701, pages at 17751, and problems from the admin panel at 20001. Those get the next free one when they are published for the first time, and problems of a contest when it is over, in its order. Until then they have none
- `difficulty`: `easy`, `medium` or `hard`
- `tag`: one of the tags from `GET /api/v1/problems/tags`. `/tags/counts` also tells how many problems have each, with `kind` only of one kind
- `company`: one of the companies from `GET /api/v1/problems/companies`. Needs `premium:use`
- `kind`: `code`, `choice`, `written` or `page`
- `ids`: up to 100 ids, separated by commas
- `progress`: `solved`, `done` (a written answer was sent), `attempted` or `todo`. Needs an access token
- `bookmarked`: `true` for the user's bookmarks. Needs an access token

`sort` is `number`, `title`, or one of them with a minus in front for the other direction. `near` is the id of a problem: then the answer is the page where that problem is, instead of `page`. The list on the page of a problem starts there, and adds pages above and below.

`GET /api/v1/problems/:id/neighbors` returns the `previous` and `next` problem, and `GET /api/v1/problems/random` any `problem`, except the one in `exclude`. Both take the same filters, and stay within the list that they make.

With an access token, each problem also has the user's `progress`. It comes from the submission service. Without that service the list still works, but has no `progress`.

`GET /api/v1/problems/solved-counts/:userId` returns how many problems of each difficulty there are, and how many the user has solved.

`GET /api/v1/problems/:id` takes an id or a slug, such as `two-sum`. It returns everything about one problem, except its hidden tests. `hasCompanies` says whether companies ask it, and with `premium:use`, `GET /api/v1/problems/:id/companies` says which. Those of the sample problems are made up.

`GET /api/v1/problems/:id/similar` returns up to five problems like it, see below.

`POST /internal/problems/pick` chooses random problems for the interviews of the submission service. Solved ones are only taken if there are too few others. `tags` narrows them, and where a company or the tags have too few, others fill up. `GET /internal/problems/:id/public` is what the AI service gets for users: only what everyone can see. For setters, `GET /internal/problems/:id/source` has the newest version with a reference solution and the start of ten tests, and the AI service checks whose problem it is.

## Similar problems

`src/utils/similarity.js` compares vectors: lists of numbers that are close to each other if two texts are. The AI service makes one from the title and statement of every published problem, and this service keeps them in `embeddings`. So a page never waits for the AI service.

- `GET /internal/embeddings/missing?model=` has the next 20 published problems without a vector of this model, or with a new text. Drafts and problems that are reserved for a contest are never among them. The AI service asks for them again and again, and sends the vectors to `POST /internal/embeddings`. If anything fails, they are simply still missing.
- A problem is similar if its text is closer than that of most others, by one standard deviation. The same tags add up to 0.05, to prefer problems that are solved the same way.
- Without a vector, for example without a key for the AI, problems with the same tags are similar.

These numbers come from a trial on December 30, 2026, with `gemini-embedding-2`, 280 problems and pairs of them that clearly belong together, such as Number of Islands and Max Area of Island. How often one of a pair had the other among its five:

| By | Found |
|---|---|
| Tags alone | 40 of 64 |
| Texts alone | 62 of 64 |
| Texts and up to 0.05 for tags | 64 of 64 |
| Texts and up to 0.3 for tags | 58 of 64 |

The bonus was chosen with the same pairs, so expect a little less for others. In a small collection, the best match can still be far away: with the 17 sample problems, some have only one or two that make sense.

## Practicing

Below `/api/v1`. What a user keeps is only for them:

| Route | What it does |
|---|---|
| `GET /daily` | The problem of the day, the same for everyone, from midnight to midnight in India |
| `GET /internal/daily/:date` | Only for other services: the id of that day's problem, for coins |
| `GET /my-problems/:id`, `PUT /my-problems/:id/note`, `/bookmark` | The user's note and bookmark for a problem |
| `GET /articles?topic=&search=` | Articles, in pages |
| `GET /articles/:slug` | One article, with its quiz. `PUT .../read` with `{ isRead }` marks it |
| `GET /roadmaps` | Roadmaps, in pages |
| `GET /roadmaps/:slug` | One roadmap with its steps and how far the user is. `PUT .../steps/:id/known` with `{ isKnown }` skips a step |
| `GET /loops?role=&company=` | Loops of interviews, in pages. `company=none` has those of no company, and `GET /loops/companies` names the companies |
| `GET /loops/:slug` | One loop with its rounds, sources and study plans. `GET /internal/loops/:slug` is the same for the submission service |
| `GET /projects?kind=&track=&level=` | Projects, in pages. `kind` is `guided`, `browser` or `sandbox` |
| `GET /projects/:slug` | One project with its milestones and how far the user is. `PUT .../items/:id` with `{ isChecked }` checks an item, and `PUT .../links` with `{ repoUrl, demoUrl }` keeps the addresses |
| `GET`, `PUT`, `DELETE /projects/:slug/workspace` | The user's files of a project that is built here. `PUT` takes `{ files, version }` |
| `PUT /projects/:slug/milestones/:id/results` | `{ passed }`: which goals the tests have found to be done |
| `GET /posts/:id/workspace` | The files that a post shows |
| `GET /my-notes` | Problems with notes, the last changed first, in pages |
| `GET /lists` | Lists in pages. `kind` is `curated`, `recent` (what companies asked lately), `public` or `mine`, and `search` looks at titles. With `problemId`, each says whether it has that problem |
| `POST /lists`, `GET`, `PUT`, `DELETE /lists/:id` | One list, with its problems in pages |
| `PUT`, `DELETE /lists/:id/problems/:problemId` | Adds or removes one problem |
| `PUT /lists/:id/curated` | Recommends a public list. Needs `problem:publish` |
| `PUT /lists/:id/hidden` | Hides a public list. Needs `discussion:moderate` |

- **Daily problem:** the first request of a day picks the one that wasn't used for the longest time. If two requests come at once, the date as a unique id lets only one of them win.
- **Plans of companies:** `30-` to `59-` in `scripts/plans` are our own selection of up to 50 problems for each company, from the [lists of reported questions](https://github.com/liquidslr/leetcode-company-wise-problems) of December 2026: what was asked often and lately counts most. The plans of LeetCode, NeetCode and takeUforward follow public copies of them. For Dynamic Programming Grandmaster there is only one such copy.
- **What companies asked lately:** `npm run plans:recent` downloads the newest version of the same lists and writes `scripts/plans/recent.json`, which seeding reads like the other plans. `make company-plans` in `codedex-infra` does both. There is a plan for each company with at least 10 problems in six months, and one for what many of them asked. Each has up to 100 problems, in sections for 30 days, 3 months and 6 months, the day of the data, and its most frequent topics. With 25 problems or more, topics are compared with what the company asked before. The lists have no license, so we only take facts from them, and choose ourselves. A company that is no longer in a new version keeps its old plan, with its date.
- **Machine learning:** `60-` to `67-`. The last one only appears after importing the problems of Deep-ML.
- **Plans of others:** to add one, put a file into `scripts/plans` and run `npm run seed -- --only-new`. Its first line is the title, then comes a line about it, and then sections with the slugs on LeetCode, one per line. The numbers of the files are the order on the page. Plans only name problems, and what CodeDex lacks is shown with a link to LeetCode. `scripts/leetcode/classics` is the place to add those. Seeding again adds problems that came later, but leaves plans alone that somebody changed in the app.

  ```
  # Weekend warm-up
  Three easy ones to start with.

  ## Arrays
  two-sum
  contains-duplicate
  ```
- **Lists:** items can have a section, such as "Week 1", which makes a list a study plan. A private list answers 404 to others. If its owner changes a recommended list, it has to be recommended again. What admins and moderators do with lists is written to the audit log.

## Discussing

Below `/api/v1`. Everyone can read, and users who are logged in can write:

| Route | What it does |
|---|---|
| `GET /posts` | Posts in pages. `kind` is `general`, `question` or `solution`, `sort` is `active`, `new` or `top`. Also by `topic` (such as `interview` or `compensation`), `company`, `tag`, `language`, `problemId`, `author` (an id) and `search` in titles and companies |
| `GET /posts/companies` | The companies that posts are about, in pages, also by `topic` |
| `GET /posts/threads/:problemId` | What the comments right below a problem belong to |
| `POST /posts`, `GET`, `PUT`, `DELETE /posts/:id` | One post. Only its author can change or delete it |
| `GET`, `POST /posts/:id/comments` | Comments in pages, by `sort`: `top` or `new`. With `parentId`, a new one is a reply |
| `GET /comments/:id/replies`, `PUT`, `DELETE /comments/:id` | Replies in pages, and changes by the author |
| `PUT /posts/:id/vote`, `/comments/:id/vote` | `value` is 1, -1, or 0 to take it back |
| `POST /posts/:id/reports`, `/comments/:id/reports` | Tells the moderators, once per user |
| `GET /my-warnings`, `PUT /my-warnings/:id/seen` | Warnings from moderators that the user has not confirmed yet |
| `PUT /posts/:id/hidden`, `/comments/:id/hidden` | Hides it, or shows it again. Needs `discussion:moderate` |
| `GET /admin/reports`, `PUT /admin/reports/:id` | What was reported, and the decision: `hide` or `dismiss`, with a warning if needed. Needs `discussion:moderate` |

- **Replies** have one level: a reply to a reply goes below the same comment. A deleted comment with replies stays without its text and author.
- **Interview and compensation** posts have a `job`: company, role, and what was asked or offered. The pay is for one year.
- **Threads:** each problem has a post of the kind `thread` with its own id, made when it is first asked for. Comments, votes on them and reports work as everywhere else, but no list shows the thread itself.
- **Anonymous** posts show no author to anyone else, and can't be found by `author`. Moderators learn it from a report. Comments always have a name.
- **Solutions** can only be shared by users who have solved the problem.
- **Votes** have an id made of the user and the target, so two clicks at once can't count twice.
- **Reports** about the same thing are one case. It keeps the text as it was reported, so changing or deleting it later hides nothing from the moderators.
- **Hidden** posts answer 404 to everyone but their author and moderators. Every decision is written to the audit log first, and nobody decides about what they wrote themselves.
- **Notifications:** authors are told about comments, replies and what moderators do, through `NotificationQueue`. If that fails, everything else still works.
- A user can write 10 posts and 60 comments in an hour.

Images in a `description` that are saved in `data/images` have addresses like `/images/two-sum-1.png`,
which are on this service.
