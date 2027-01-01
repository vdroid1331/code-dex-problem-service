"""Makes problems.json from source/*.md. Runs in the image of the evaluator for PyTorch, see README.md.

The NumPy solution makes the answers, and the one in PyTorch has to find the same. Where there is
only one, `check` is a second way to the same answers, or `expect` has some that were worked out by hand.
"""
import contextlib
import json
import math
import pathlib
import re
import sys
import traceback

import numpy as np

import format

HERE = pathlib.Path(__file__).parent
TOLERANCE = 1e-5
SAMPLES = 2
FIRST_NUMBER = 11001
# Plain Python for other roles, which has nothing to do with models that learn
NO_MODELS = {"Data Engineering", "AI Engineering", "Forward Deployed"}
FAKE_MODEL = """

In the examples, a model is shown by its fixed replies. Those in a list come one after the other. In a dictionary, the reply belongs to the first key that is in the prompt, or to `""` if there is none. `<error>` raises a `ConnectionError`."""
NAMES = {"PYTHON": "NumPy", "PYTORCH": "PyTorch"}


class Make:
    """The short names in the tests: random numbers that are the same each time."""

    def __init__(self, seed):
        self.random = np.random.RandomState(seed)

    def names(self):
        r = self.random
        clean = lambda values: (np.round(values, 2) + 0.0).tolist()
        return {
            "n": lambda *shape: clean(r.randn(*shape)),
            "u": lambda low, high, *shape: clean(r.uniform(low, high, shape or None)),
            "i": lambda low, high, *shape: r.randint(low, high, shape or None).tolist() if shape else int(r.randint(low, high)),
            "b": lambda *shape: (r.rand(*shape) < 0.5).tolist(),
            "perm": lambda size: r.permutation(size).tolist(),
            "pick": lambda items, size: [items[j] for j in r.randint(0, len(items), size)],
            "prob": lambda *shape: normalized(r.uniform(0.1, 1, shape)),
            "fine": lambda *shape: normalized(r.uniform(0.1, 1, shape), 6),
            "np": np, "math": math, "true": True, "false": False,
        }


def normalized(values, digits=2):
    """Rows that add up to exactly 1. With more digits, two sums are never the same by chance."""
    values = np.floor(values / values.sum(-1, keepdims=True) * 10 ** digits) / 10 ** digits
    values[..., -1] = 1 - values[..., :-1].sum(-1)
    return np.round(values, digits).tolist()


def run(language, code, signature, inputs):
    """Like the evaluator, but all tests in one process."""
    start, end = format.around(language, signature)
    space = {"__name__": "solution"}
    with contextlib.redirect_stdout(None): # the code changes it
        exec(compile(start + "\n" + code + "\n" + end, f"{signature[0]}.{language}.py", "exec"), space)
    outputs = []
    for lines in inputs:
        args = [space["_read"](kind, line) for (_, kind), line in zip(signature[1], lines)]
        outputs.append(space["_plain"](space[signature[0]](*args)))
    return outputs


def prove_bug(code, signature, inputs, outputs):
    """Users start with this code and look for its mistake. So it has to be right sometimes, and wrong sometimes."""
    right = 0
    for lines, output in zip(inputs, outputs):
        try: right += not differ(run("PYTHON", code, signature, [lines])[0], output)
        except Exception: pass
    assert 0 < right < len(outputs), f"the broken code passes {right} of {len(outputs)} tests"


def differ(a, b):
    if isinstance(a, bool) or isinstance(b, bool) or isinstance(a, str) or a is None:
        return a != b or type(a) is not type(b)
    if isinstance(a, (int, float)):
        return not isinstance(b, (int, float)) or not abs(a - b) <= TOLERANCE * max(1, abs(b))
    if isinstance(a, dict):
        return not isinstance(b, dict) or a.keys() != b.keys() or any(differ(a[key], b[key]) for key in a)
    return not isinstance(b, list) or len(a) != len(b) or any(differ(x, y) for x, y in zip(a, b))


def shorter(value):
    """Numbers with 8 digits after the point: enough for the tolerance, and readable."""
    if isinstance(value, float):
        return round(value, 8) + 0.0 if abs(value) >= 1e-4 or value == 0 else float(f"{value:.6g}")
    if isinstance(value, list): return [shorter(item) for item in value]
    if isinstance(value, dict): return {key: shorter(item) for key, item in value.items()}
    return value


def shown(value):
    """For examples: with 4 digits, and matrices with a row in each line."""
    if isinstance(value, float): return f"{value:.4f}".rstrip("0").rstrip(".") if abs(value) >= 1e-3 or value == 0 else f"{value:.3g}"
    if isinstance(value, list): return "[" + ", ".join(map(shown, value)) + "]"
    return json.dumps(value, ensure_ascii=False)


def example(number, params, lines, output):
    given = "\n".join(f"{name} = {shown(json.loads(line))}" for (name, _), line in zip(params, lines))
    return f"### Example {number}\n\n```\n{given}\n\nAnswer: {shown(output)}\n```"


def build(problem):
    signature = problem["signature"]
    make = Make(sum(map(ord, problem["slug"]))).names()
    tests = [eval(f"({line},)", make) for line in re.split(r"\n(?!\s)", problem["tests"]) if line.strip()]
    assert all(len(test) == len(signature[1]) for test in tests), "the tests have another number of arguments"
    inputs = [[json.dumps(value, ensure_ascii=False) for value in test] for test in tests]

    outputs = run("PYTHON", problem["numpy"], signature, inputs)
    text = json.dumps(outputs)
    assert "NaN" not in text and "Infinity" not in text, "an answer is not a number"
    assert len(tests) >= 4 and len(set(map(json.dumps, outputs))) > 1, "too few different tests"
    second = "torch" if "torch" in problem else "check" if "check" in problem else None
    if second:
        others = run("PYTORCH" if second == "torch" else "PYTHON", problem[second], signature, inputs)
        for i, (one, other) in enumerate(zip(outputs, others)):
            assert not differ(one, other), f"test {i + 1}: {second} finds {shown(other)[:300]}, not {shown(one)[:300]}"
    if "expect" in problem:
        for i, line in enumerate(problem["expect"].splitlines()):
            assert not differ(outputs[i], json.loads(line)), f"test {i + 1}: {shown(outputs[i])[:300]} is not {line[:300]}"
    assert second or "expect" in problem, "nothing checks the answers"

    if "broken" in problem: prove_bug(problem["broken"], signature, inputs, outputs)

    outputs = shorter(outputs)
    solutions = {"PYTHON": f"import numpy as np\n\n{problem['numpy']}"}
    if "torch" in problem: solutions["PYTORCH"] = f"import torch\n\n{problem['torch']}"
    examples = "\n\n".join(example(i + 1, signature[1], inputs[i], outputs[i]) for i in range(SAMPLES))
    source = f"\n\nFrom the paper {problem['paper'].strip()}." if "paper" in problem else ""
    # Whole numbers in an array may also come back as 2.0, which is no other answer, but another text
    exact = not re.search(r"array|ints|float|weights", signature[2]) and not re.search(r"\d\.\d", json.dumps(outputs))
    # The checker finds numbers in lists, but not behind the name in an object
    assert exact or not any(isinstance(output, dict) for output in outputs), "numbers with a point belong into a list, not a dict"
    if exact and second: assert json.dumps(outputs) == json.dumps(shorter(others)), f"{second} finds the same numbers, but writes them differently"
    if any(kind in ("model", "models") for _, kind in signature[1]): source += FAKE_MODEL
    return {
        "title": problem["title"], "slug": problem["slug"], "difficulty": problem["difficulty"],
        "tags": list(dict.fromkeys([*([] if NO_MODELS & {*problem["tags"]} else ["Machine Learning"]), *problem["tags"], *(["Research Paper"] if "paper" in problem else [])])),
        "description": f"{problem['statement']}{source}\n\n{examples}",
        "editorial": problem["notes"] + "".join(f"\n\n### {NAMES[language]}\n\n```python\n{code}\n```" for language, code in solutions.items()),
        "checker": {"type": "exact"} if exact else {"type": "float", "tolerance": TOLERANCE},
        "testCases": [
            {"input": "\n".join(lines), "output": json.dumps(output, separators=(",", ":"), ensure_ascii=False), "isSample": i < SAMPLES}
            for i, (lines, output) in enumerate(zip(inputs, outputs))
        ],
        "codeStubs": [
            {"language": language, "userSnippet": problem.get("broken") or format.stub(language, signature), **dict(zip(("startSnippet", "endSnippet"), format.around(language, signature)))}
            for language in solutions
        ],
        "solutions": solutions,
    }


def main():
    only = sys.argv[1:]
    target = HERE / "problems.json"
    numbers = {problem["slug"]: problem["number"] for problem in json.loads(target.read_text())} if target.exists() else {}
    built, failed = [], 0
    for file in sorted((HERE / "source").glob("*.md")):
        if only and file.stem not in only: continue
        for problem in format.parse(file.read_text()):
            try:
                built.append(build(problem))
            except Exception as error:
                failed += 1
                where = [frame for frame in traceback.extract_tb(error.__traceback__) if frame.filename.endswith((".PYTHON.py", ".PYTORCH.py"))]
                print(f"FAIL {file.stem}: {problem['title']}: {type(error).__name__}: {error}" + (f" (line {where[-1].lineno} of {where[-1].filename})" if where else ""))
    slugs = [problem["slug"] for problem in built]
    assert len(set(slugs)) == len(slugs), sorted({slug for slug in slugs if slugs.count(slug) > 1})
    print(f"{len(built)} problems, {sum(len(problem['testCases']) for problem in built)} tests, {failed} failed")
    if only or failed: sys.exit(failed > 0)
    # Numbers never change, because people search for them. New problems take the next ones
    for problem in built:
        problem["number"] = numbers.setdefault(problem["slug"], max(numbers.values(), default=FIRST_NUMBER - 1) + 1)
    target.write_text(json.dumps(built, indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
