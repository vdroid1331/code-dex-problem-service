# Machine learning problems

610 problems of our own about maths, data science, machine learning, deep learning, language processing (NLP), language models, image generation, reinforcement learning, data pipelines, applications with language models, bringing models to users and work at customers, and [45 of a course](#build-an-llm-from-scratch).
266 of ours are the central idea of a research paper, with a link to it. Their texts, solutions and tests are our own. A few topics for language processing were suggested by the [NLP 100 Exercise](https://nlp100.github.io/en/).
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
- **Fake models:** a `model` is a function that takes a prompt and returns a text, and `models` are several by name. In a test, a list has its replies one after another, and an object has the reply for each text that a prompt can contain, with `""` for all others. The reply `<error>` raises a `ConnectionError`. The statement explains this on its own.
- **Tests** are Python, one per line, and only the arguments. The first two are examples, and small. `n(5, 3)` has normal random numbers in this shape, `u(low, high, 5, 3)` even ones, `i(low, high, 5)` whole ones, `b(5)` true or false, and `prob(5, 3)` rows that add up to 1. `Make` in `build.py` has all of them.
- **Answers** come from the NumPy solution, and the one in PyTorch has to find the same. So a mistake would have to be in both. If a problem makes no sense in PyTorch, a second program under `--- check` takes its place, or answers worked out by hand under `--- expect`, and users only get Python.
- **Comparing** answers with a tolerance is the rule for everything that returns arrays, so 2.0 is as good as 2. Others, such as lists of words, have to be the same text.
- **Numbers with a point** have to be returned in a list, not as a value in a `dict`, where the checker can't find them. The build refuses it.
- **Code to repair:** `--- broken` has Python with a mistake, and users start with it instead of an empty function. The build refuses it if it passes all tests, or none.
- **Papers:** `--- paper` has a link and the title, as Markdown. The problem then gets the tag "Research Paper".

Then build `problems.json`, which is committed. It needs PyTorch, which is in the evaluator's image. The evaluator makes it when it starts:

    image=$(docker images --filter 'reference=codedex-pytorch' --format '{{.Repository}}:{{.Tag}}' | head -1)
    docker run --rm --network none -v "$PWD/scripts/ml:/ml" -w /ml "$image" python3 build.py

Problems keep their numbers, and new ones get the next. `npm run seed:check` submits both solutions of every problem.

## Build an LLM from Scratch

TensorTonic's course [Build an LLM from Scratch](https://github.com/TensorTonic/build-llm-from-scratch) has 45 steps, under the
MIT license, which is in `LICENSE-tensortonic.txt`. `course.json` has them as problems 12701 to 12745, with the tag "LLM From Scratch".
Only the first seven steps come with a solution, so the others are in `course-solutions.py`, and are ours. All of them find
the answers that the course expects. After a change, or when `problems.json` has new titles:

    git clone --depth 1 https://github.com/TensorTonic/build-llm-from-scratch data/sources/build-llm-from-scratch
    docker run --rm --network none -v "$PWD/scripts/ml:/ml" -v "$PWD/data/sources/build-llm-from-scratch:/src:ro" "$image" python3 /ml/course.py /src /ml/problems.json /ml/course.json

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

Some ideas for bringing models to users (`24-ml-engineering.md`) come from [ML Engineer from Scratch](https://github.com/ggbifulco/ml-engineer-from-scratch) (code MIT, texts CC BY 4.0). The texts, solutions and tests are our own.

The ideas for the array exercises come from [DS-1000](https://github.com/xlang-ai/DS-1000), a collection of questions
from Stack Overflow (CC BY-SA 4.0). Nothing of its text, code or tests is here.
Some others were inspired by [100 numpy exercises](https://github.com/rougier/numpy-100) (MIT), and the tensor puzzles follow
[Tensor Puzzles](https://github.com/srush/Tensor-Puzzles) by Sasha Rush (MIT), with texts, solutions and tests of our own.
