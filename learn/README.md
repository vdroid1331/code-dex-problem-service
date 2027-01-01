# Articles and roadmaps

The service reads these files when it starts. `npm test` checks that all articles, questions, problems and sections of study plans they name exist.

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
    plan: Title of a Plan / Section: 4
    plan: Title of a Plan: 5
    What to look for, in Markdown.

Each stage is a row, and lines lead from the steps in `after`, which have to be in a stage before. The number after a plan says how many of its problems are enough. The id must stay the same, as what users marked is saved with it.

A step is done when all articles are read, all problems under `solve` are solved and enough of each plan are, or when the user says "I know this already". Plans that need an import may be missing, so every step also needs an article, or problems that come with CodeDex.

All texts are our own. Please don't copy from other roadmaps: most don't allow it.
