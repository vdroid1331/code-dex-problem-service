# Machine learning problems

192 problems about machine learning, deep learning, language models, image generation and reinforcement learning.
More than 100 of them are the central idea of a research paper, with a link to it. Their texts, solutions and tests are our own.
They have the numbers from 11001 on, and `npm run seed` adds them.

A solution is a function in Python with NumPy, or in PyTorch. A test has one argument per line, as JSON. The code around
the solution turns them into arrays or tensors, and prints the answer as JSON. Numbers may differ by 0.00001. What a solution prints itself goes to stderr, and is no part of its answer.

## Add a problem

Problems are in `source/*.md`, one after the other:

    === Title | easy | Tag, Another Tag | name(x: array, k: int) -> array
    What to do. Formulas are in LaTeX, between ```math and ```.
    --- notes
    How it works. This is the editorial, together with the solutions.
    --- numpy
    def name(x, k):
        ...
    --- torch
    def name(x, k):
        ...
    --- tests
    [[1, 2], [3, 4]], 2
    n(5, 3), 4

- **Types:** `array` (numbers), `ints`, `bools`, `arrays` (a list of them) and `weights` (arrays by name) become NumPy arrays or tensors. `int`, `float`, `str` and lists stay what they are.
- **Tests** are Python, one per line, and only the arguments. The first two are examples, and small. `n(5, 3)` has normal random numbers in this shape, `u(low, high, 5, 3)` even ones, `i(low, high, 5)` whole ones, `b(5)` true or false, and `prob(5, 3)` rows that add up to 1. `Make` in `build.py` has all of them.
- **Answers** come from the NumPy solution, and the one in PyTorch has to find the same. So a mistake would have to be in both. If a problem makes no sense in PyTorch, a second program under `--- check` takes its place, or answers worked out by hand under `--- expect`, and users only get Python.
- **Papers:** `--- paper` has a link and the title, as Markdown. The problem then gets the tag "Research Paper".

Then build `problems.json`, which is committed. It needs PyTorch, which is in the evaluator's image. The evaluator makes it when it starts:

    image=$(docker images --filter 'reference=codedex-pytorch' --format '{{.Repository}}:{{.Tag}}' | head -1)
    docker run --rm --network none -v "$PWD/scripts/ml:/ml" -w /ml "$image" python3 build.py

Problems keep their numbers, and new ones get the next. `npm run seed:check` submits both solutions of every problem.

## Deep-ML

[Deep-ML](https://www.deep-ml.com) has published some of its problems in [a repository](https://github.com/Open-Deep-ML/DML-OpenProblem). This converts them:

    git clone --depth 1 https://github.com/Open-Deep-ML/DML-OpenProblem data/sources/deepml
    docker run --rm --network none -v "$PWD/scripts/ml:/ml:ro" -v "$PWD/data:/data" "$image" python3 /ml/deepml.py /data/sources/deepml /data/ml.json /ml/problems.json
    npm run seed:ml

154 of 165 can be used. The others have broken code, answers by chance or a single test. They are only for Python, have 12000 plus
their number on Deep-ML (one number is there twice), and the tag "Deep-ML".

Their license only allows educational use, and nothing that earns money. So they stay in `data/`, which is not committed, and have
to go before CodeDex is a business. Each one says where it comes from.

## Sources

The ideas for the array exercises come from [DS-1000](https://github.com/xlang-ai/DS-1000), a collection of questions
from Stack Overflow (CC BY-SA 4.0). Nothing of its text, code or tests is here.
