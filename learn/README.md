# Articles, roadmaps, projects and loops

The service reads these files when it starts. `npm test` checks that all articles, projects, questions, problems and sections of study plans they name exist.

## An article: `articles/NNN-name.md`

The number only gives the order within a topic. The rest of the name is the address: `/learn/name`.

    # Title
    Topic
    One sentence about it, up to 160 characters.
    quiz: slug-of-a-question, another-one
    ---
    The text, in Markdown

The topic is one of `ARTICLE_TOPICS` in `codedex-shared`. The quiz consists of choice questions from `scripts/questions`. Only articles about interviews may do without. Blocks ```` ```mermaid ````, ```` ```chart ```` and ```` ```math ```` work as in statements. A link to another article is `(/learn/name)`.

## A roadmap: `roadmaps/NN-name.md`

    # Title
    10 weeks
    What it is about, and for whom.

    ## A stage
    ### id: Title of a step
    after: id-of-a-step, another-one
    read: article, another-article
    solve: slug-of-a-problem
    build: slug-of-a-project
    plan: Title of a Plan / Section: 4
    plan: Title of a Plan: 5
    What to look for, in Markdown.

Each stage is a row, and lines lead from the steps in `after`, which have to be in a stage before. The number after a plan says how many of its problems are enough. The id must stay the same, as what users marked is saved with it.

A step is done when all articles are read, all problems under `solve` are solved, all milestones of the projects under `build` are done and enough of each plan are, or when the user says "I know this already". Plans that need an import may be missing, so every step also needs an article, or problems that come with CodeDex.

## A loop: `loops/NN-name.md`

    # Title
    role: SDE 1
    company: Name
    asOf: 2027-01-02
    source: What it is, and from when | https://address
    What candidates report, in one or two sentences.

    ## Name of a round
    minutes: 90
    questions: Aptitude 10, CS Basics 10
    problems: 2 coding, medium, Low-Level Design
    plan: Title of a Plan / Section
    What to expect.

`role` is one of `LOOP_ROLES` in `codedex-shared`, or missing. `company`, `asOf` and `source` belong together: a loop of a company needs all three. Write only what the sources say, in your own words. Companies don't publish their rounds, so nothing here is official.

A round has `questions`, `problems` or both, which then share the clock. After the number comes the kind: `coding`, `sql`, `design`, `talk` or `page`, then a difficulty and tags if it needs them. The plans are for preparing, and the study plan of the loop takes its problems from them.

## A project: `projects/NN-name.md`

    # Title
    track: Backend
    level: easy
    hours: 15
    skills: HTTP, SQL
    What it is, in one or two sentences, up to 200 characters.
    ---
    Why it is worth building, in Markdown
    ## id: Title of a milestone
    read: article
    solve: slug-of-a-problem
    What to do, in Markdown.
    - [ ] Something one can see or try
    > hint: Something that helps

The track is one of `PROJECT_TRACKS` in `codedex-shared`, and each has at least two projects. A milestone is done when its whole checklist is, which only the user can tell. An item is saved under a hash of its text, so it may move, but a changed text has to be checked again.

## A project in the browser: `projects/NN-name/`

| File | What it has |
|---|---|
| `project.md` | The same as above, without checklists |
| `start/` | The files one begins with. `index.html` is where the page starts |
| `tests/id.js` | The tests of the milestone with this id. Each begins with `// test: What has to be so`, which is also the goal that users see. `(360 px)` at the end of that line sets the width of the window |
| `tests/setup.js` | Runs before the code of the user in all tests, for example to stop the clock. It can be left out |
| `solution/` | Files that are different in the end. They never leave the service |

Tests have the helpers from [scripts/frontend](../scripts/frontend/README.md), and `load("src/money.js")`, which gives what a file exports. `npm run check:pages` in the frontend runs all of them: the solution has to pass everything, and the files from the start have to fail in each milestone.

## A project in the sandbox: `projects/NN-name/`

The same files, but the judge runs them, in Node.js or Python. `project.md` has two more lines: `environment: node` or `python` (`PROJECT_ENVIRONMENTS` in `codedex-shared`), and `run: node src/main.js`, the command behind "Run".

- Tests are `tests/id.js`, where each begins with `// test:`, or `tests/id.py`, with `# test:`. One fails if it throws. `tests/setup.js` or `setup.py` is put in front of each, so it can have imports and helpers.
- Each test is a process of its own in a new copy of the files, without the internet, for up to 10 seconds and 512 MB.
- Users can read the tests and the setup. In what a failing test says, they should find what is wrong, so add a text where the values alone don't tell.

`npm run check:projects` in the evaluator checks these like `check:pages` does the others, in the real sandbox.

All texts are our own. Please don't copy from other roadmaps: most don't allow it.
