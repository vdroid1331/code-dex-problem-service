"""Converts a copy of Deep-ML's open problems into data/ml.json. See README.md. Runs in the evaluator's image for Python.

Their tests are code that prints something. So that the format of a print doesn't matter, the code around a
solution replaces print in the tests by one that writes arrays, lists and numbers in a single way. The answers
come from their own solutions, and have to fit the outputs that they give.
"""
import ast
import contextlib
import io
import json
import pathlib
import re
import sys
import warnings

TOLERANCE = 1e-4  # many answers are rounded to four digits
FIRST_NUMBER = 12000  # plus the number on Deep-ML
SAMPLES = 1
SOURCE = "https://github.com/Open-Deep-ML/DML-OpenProblem"
TAGS = {"NLP": "Natural Language Processing", "calculus": "Calculus", "Linear Algebra for Machine Learning": "Linear Algebra"}

START = """import collections, functools, heapq, itertools, json, math, random, re, string, sys
from typing import *

import numpy as np

_stdout, sys.stdout = sys.stdout, sys.stderr # so that a solution can print something, too
"""
END = """
def _plain(value):
    if isinstance(value, (np.ndarray, np.generic)): return _plain(value.tolist())
    if isinstance(value, (list, tuple)): return [_plain(item) for item in value]
    if isinstance(value, (set, frozenset)): return sorted(map(_plain, value), key=str)
    if isinstance(value, dict): return {str(_plain(key)): _plain(item) for key, item in value.items()}
    if isinstance(value, float) and value != value: return "nan"
    if isinstance(value, float) and value in (math.inf, -math.inf): return str(value)
    if isinstance(value, float): return round(value, 10) + 0.0
    return value if value is None or isinstance(value, (bool, int, str)) else str(value)

def _show(*values, **_):
    print(*(value if isinstance(value, str) else json.dumps(_plain(value), separators=(", ", ": "), ensure_ascii=False) for value in values), file=_stdout)

if __name__ == "__main__":
    exec(compile(sys.stdin.read(), "test", "exec"), {**globals(), "print": _show})
"""


def formulas(text):
    """$x$ becomes `\\(x\\)` and $$x$$ a block, as the page expects them. Leaves code alone."""
    def convert(part):
        block = lambda match: f"\n\n```math\n{re.sub(chr(10) + '+', chr(10), match[1].strip())}\n```\n\n"
        part = re.sub(r"\$\$(.+?)\$\$", block, part, flags=re.S)
        part = re.sub(r"\\\[(.+?)\\\]", block, part, flags=re.S)
        pieces = re.split(r"(```math\n.*?\n```)", part, flags=re.S)
        inline = lambda match: f"`\\({match[1].strip()}\\)`"
        # Some have spaces, as in $ x $. Then only the count tells whether all of a line are formulas
        dollars = lambda line: re.sub(r"\$([^$]+)\$" if line.count("$") % 2 == 0 else r"\$(?!\s)([^$]+?)(?<!\s)\$(?!\d)", inline, line)
        pieces[::2] = ["\n".join(dollars(re.sub(r"\\\((.+?)\\\)", inline, line)) for line in piece.split("\n")) for piece in pieces[::2]]
        return "".join(pieces)
    parts = re.split(r"(```.*?```|`[^`\n]+`)", text, flags=re.S)
    parts[::2] = map(convert, parts[::2])
    return re.sub(r"\n{3,}", "\n\n", "".join(parts)).strip()


def numbers(text):
    return [float(number) for number in re.findall(r"(?<![\w.])-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?(?![\w])", text, flags=re.I)]


def fits(expected, output):
    """Whether the same numbers are in both, in the precision that the expected output has."""
    a, b = numbers(re.sub(r"dtype=\w+|#|float64|int64", "", expected)), numbers(output)
    if not a: return sorted(re.findall(r"\w+", expected.lower())) == sorted(re.findall(r"\w+", output.lower()))
    return len(a) == len(b) and all(abs(x - y) <= 6e-3 * max(1, abs(x)) for x, y in zip(a, b))


def start(starter, solution):
    """Some of their starting code is broken. Then only the heads of the functions."""
    try:
        compile(starter, "starter", "exec")
        return starter
    except SyntaxError:
        heads = [f"def {node.name}({ast.unparse(node.args)}):\n    # Write your code here\n    pass" for node in ast.parse(solution).body if isinstance(node, ast.FunctionDef)]
        return "import numpy as np\n\n" + "\n\n".join(heads)


def convert(folder):
    read = lambda name: (folder / name).read_text()
    meta, example = json.loads(read("meta.json")), json.loads(read("example.json"))
    solution, starter = read("solution.py").strip().expandtabs(4), read("starter_code.py").strip().expandtabs(4)
    starter = start(starter, solution)
    program = compile(f"{START}\n{solution}\n{END}", "main.py", "exec")
    tests = []
    for test in json.loads(read("tests.json")):
        outputs = set()
        for _ in range(2):  # random answers can't be checked
            out, before = io.StringIO(), sys.stdin
            sys.stdin = io.StringIO(test["test"])
            try:
                with contextlib.redirect_stdout(out): exec(program, {"__name__": "__main__"})
            finally:
                sys.stdin = before
            outputs.add(out.getvalue().strip())
        assert len(outputs) == 1, "the answer is random"
        output = outputs.pop()
        assert output, "a test prints nothing"
        if not fits(test["expected_output"], output):
            raise AssertionError(f"their output {test['expected_output'][:200]!r} doesn't fit {output[:200]!r}")
        if test["test"] not in [known["input"] for known in tests]:
            tests.append({"input": test["test"], "output": output, "isSample": len(tests) < SAMPLES})
    assert len(tests) > 1, "a single test"
    # What the tests use has to be in the code that users start with
    names = set(re.findall(r"^(?:def|class) (\w+)", solution, re.M))
    used = {name for name in names if any(re.search(rf"\b{name}\b", test["input"]) for test in tests)}
    missing = sorted(used - set(re.findall(r"^(?:def|class) (\w+)", starter, re.M)))
    if missing: starter = f"# The tests use {' and '.join(missing)}, too\n{starter}"

    title = meta["title"].strip()
    description = (
        f"{formulas(read('description.md'))}\n\n### Example\n\n```\n{example['input'].strip()}\n\nAnswer:\n{example['output'].strip()}\n```\n\n"
        f"{formulas(example.get('reasoning', ''))}\n\n"
        f"Answers may differ by {TOLERANCE}. From [Deep-ML]({SOURCE}), for educational use."
    )
    return {
        "number": FIRST_NUMBER + int(meta["id"]), "title": title, "slug": re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-"),
        "difficulty": meta["difficulty"], "tags": list(dict.fromkeys(["Machine Learning", TAGS.get(meta["category"], meta["category"]), "Deep-ML"])),
        "description": description, "editorial": f"{formulas(read('learn.md'))}\n\n### Solution\n\n```python\n{solution}\n```",
        "checker": {"type": "float", "tolerance": TOLERANCE}, "testCases": tests,
        "codeStubs": [{"language": "PYTHON", "userSnippet": starter, "startSnippet": START, "endSnippet": END}],
    }


def main():
    warnings.simplefilter("ignore")
    source, target, own = map(pathlib.Path, sys.argv[1:4])
    taken = {problem[key] for problem in json.loads(own.read_text()) for key in ("title", "slug")}
    problems, left_out = [], []
    for folder in sorted((source / "questions").iterdir()):
        try:
            problem = convert(folder)
        except BaseException as error:  # also a solution that calls exit
            left_out.append(f"{folder.name}: {type(error).__name__}: {error}")
            continue
        if problem["title"] in taken or problem["slug"] in taken:
            problem.update(title=f"{problem['title']} (Deep-ML)", slug=f"{problem['slug']}-deep-ml")
        while problem["number"] in taken: problem["number"] += 500  # Deep-ML has one twice
        taken |= {problem["title"], problem["slug"], problem["number"]}
        problems.append(problem)
    target.write_text(json.dumps(sorted(problems, key=lambda problem: problem["number"]), indent=1, ensure_ascii=False) + "\n")
    print(f"{len(problems)} problems, {sum(len(problem['testCases']) for problem in problems)} tests. Left out {len(left_out)}:")
    print("\n".join(left_out))


if __name__ == "__main__":
    main()
