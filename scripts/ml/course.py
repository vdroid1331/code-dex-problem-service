"""Converts a copy of TensorTonic's course "Build an LLM from Scratch" into course.json. See README.md.

Each case becomes a test: code that calls the function and prints what it returns. The code around a
solution is the one for Deep-ML's problems, so the format of a print doesn't matter. Their own solution
(or ours, where they have none) makes the answers, and has to find the ones they give. Runs in the evaluator's image for PyTorch.
"""
import contextlib
import io
import json
import pathlib
import re
import sys

import numpy as np
import torch

import deepml

SOURCE = "https://github.com/TensorTonic/build-llm-from-scratch"
FIRST_NUMBER = 12700  # plus the number in the course
SAMPLES = 2
EASY = {1, 4, 5, 6, 9, 10, 12, 13, 14, 15, 18, 19, 28, 31, 35, 36, 38, 40, 41}
HARD = {2, 11, 25, 29, 32, 44, 45}
TIGHT = {33, 34, 35, 36, 37}  # learning rates are small, so they need a smaller tolerance
OWN = dict(re.findall(r"^# === (\d+)\n(.*?)(?=^# === |\Z)", (pathlib.Path(__file__).parent / "course-solutions.py").read_text(), re.M | re.S))
TAGS = {"01": "Natural Language Processing", "02": "Generative AI", "03": "Deep Learning", "04": "Calculus", "05": "Optimization", "06": "Generative AI"}

SORTED = '{str(_plain(key)): _plain(item) for key, item in value.items()}'
START = {
    "PYTHON": deepml.START,
    "PYTORCH": deepml.START.replace("import numpy as np\n", "import numpy as np\nimport torch\nimport torch.nn as nn\nimport torch.nn.functional as F\n"),
}
END = {
    # The order of a dictionary's keys doesn't matter
    "PYTHON": deepml.END.replace(SORTED, f"dict(sorted({SORTED}.items()))"),
}
END["PYTORCH"] = END["PYTHON"].replace("    if isinstance(value, (list", "    if isinstance(value, torch.Tensor): return _plain(value.detach().tolist())\n    if isinstance(value, (list", 1)


def code(value):
    """Their way to store a value, as the code that makes it."""
    if isinstance(value, list): return f"[{', '.join(map(code, value))}]"
    if value in (np.inf, -np.inf): return f"{'-' * (value < 0)}math.inf"
    if not isinstance(value, dict): return repr(value)
    if "__rng__" in value: return f"np.random.default_rng({value['__rng__']})"
    if "__tuple__" in value: return f"({''.join(code(item) + ', ' for item in value['__tuple__'])})"
    if "__dict__" in value: return f"{{{', '.join(f'{code(key)}: {code(item)}' for key, item in value['__dict__'])}}}"
    for name, make, kind in (("__tensor__", "torch.tensor", "torch."), ("__ndarray__", "np.array", "np.")):
        if name in value:
            shape = f".reshape({value['shape']})" if 0 in value["shape"] else ""
            grad = ", requires_grad=True" if value.get("requires_grad") else ""
            dtype = "" if value["dtype"].startswith("<U") else f", dtype={kind}{value['dtype']}"
            content = json.loads(json.dumps(value[name]), parse_float=lambda text: float(str(np.float32(text)))) if value["dtype"] == "float32" else value[name]
            return f"{make}({code(content)}{dtype}{grad}){shape}"
    assert not any(key.startswith("__") for key in value), value.keys()
    return f"{{{', '.join(f'{key!r}: {code(item)}' for key, item in value.items())}}}"


def run(program, test):
    out, before = io.StringIO(), sys.stdin
    sys.stdin = io.StringIO(test)
    try:
        with contextlib.redirect_stdout(out): exec(program, {"__name__": "__main__"})
    finally:
        sys.stdin = before
    return out.getvalue().strip()


def whole(output):
    try:
        return json.loads(output)
    except ValueError:  # text
        return output


def same(a, b):
    if isinstance(a, dict): return isinstance(b, dict) and a.keys() == b.keys() and all(same(a[key], b[key]) for key in a)
    if isinstance(a, list): return isinstance(b, list) and len(a) == len(b) and all(map(same, a, b))
    if isinstance(a, float) or isinstance(b, float): return abs(a - b) <= 1e-5 * max(1, abs(b))
    return a == b


def statement(text):
    """Only what belongs to the task: nothing about files, their checker or their site."""
    text = re.sub(r"Fill in (.+?) in `exercise\.py`\.", r"Write \1.", text)
    text = re.sub(r"^This exercise uses [^\n]*?\.(?=\s)[ ]?", "", text, flags=re.M)
    about_checks = re.compile(r"[Cc]hecker|the site\b|(is|are) rejected|not accepted|also passes|also accepted|The rule that keeps an element when")
    kept = []
    for line in text.split("\n"):
        sentences = [line] if line.startswith("|") else re.split(r"(?<=\.)\s+(?=[A-Z`])", line)
        left = " ".join(sentence for sentence in sentences if not about_checks.search(sentence))
        if left or not line: kept.append(left if left.startswith("- ") or not line.startswith("- ") else f"- {left}")
    return re.sub(r"\n{3,}", "\n\n", "\n".join(kept)).strip()


def convert(folder, solutions):
    number, spec = int(folder.name[:2]), json.loads((folder / "cases.json").read_text())
    text, starter = (folder / "README.md").read_text(), (folder / "exercise.py").read_text().strip()
    language = "PYTORCH" if "import torch" in starter else "PYTHON"
    if str(number) in OWN:
        solution = f"import {'torch' if language == 'PYTORCH' else 'numpy as np'}\n\n{OWN[str(number)].strip()}"
    else:
        solution = (solutions / folder.parent.name / folder.name / "exercise.py").read_text().strip()
    program = compile(f"{START[language]}\n{solution}\n{END[language]}", "main.py", "exec")

    parts = dict(re.findall(r"^## (.+?)\n(.*?)(?=^## |\Z)", text, re.M | re.S))
    title = re.sub(r"^# \d+\. ", "", text.split("\n")[0]).strip()
    title = " ".join(word if word in ("a", "an", "of", "in", "with", "and", "the", "to", "for", "from", "on", "by") and i else word[0].upper() + word[1:] for i, word in enumerate(title.split()))
    intro = text.split("## Task")[0].split("\n", 1)[1].strip()

    tests = []
    for case in spec["cases"]:
        if "bfloat16" in json.dumps(case): continue  # so few digits that right answers would differ
        lines = [f"{name} = {code(value)}" for name, value in case["args"].items()]
        call = f"{case.get('function', spec['function'])}({', '.join(f'{name}={name}' for name in case['args'])})"
        test = "\n".join([*lines, f"print({f'list({call})' if spec.get('consume') else call})"])
        output = run(program, test)
        if output != run(program, test) or "rng" in case["args"] and case["args"]["rng"] is None and case["args"].get("p"): continue  # random
        expected = run(program, f"print({code(case['expected'])})")
        assert same(whole(output), whole(expected)), f"{case['name']}: {output[:200]} is not {expected[:200]}"
        tests.append({"input": test, "output": output, "isSample": False})
    # Small ones first, as examples
    for test in sorted(tests, key=lambda test: abs(len(test["input"]) - 150))[:SAMPLES]: test["isSample"] = True
    tests.sort(key=lambda test: not test["isSample"])
    assert len(tests) >= 4, "too few tests"

    hint = re.search(r"<summary>Hint</summary>(.*?)</details>", parts["Ideas you need"], re.S)
    ideas = re.sub(r"<details>.*?</details>", "", parts["Ideas you need"], flags=re.S).strip()
    return {
        "number": FIRST_NUMBER + number, "title": title, "slug": re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-"),
        "difficulty": "easy" if number in EASY else "hard" if number in HARD else "medium",
        "tags": ["Machine Learning", TAGS[folder.parent.name[:2]], "LLM From Scratch"],
        "description": f"{intro}\n\n{statement(parts['Task'])}\n\n### Example\n\n{statement(parts['Example'])}\n\nStep {number} of 45 of [Build an LLM from Scratch]({SOURCE}) by TensorTonic, MIT license.",
        "editorial": f"{ideas}\n\n{hint[1].strip() if hint else ''}\n\n### Solution\n\n```python\n{solution}\n```",
        "checker": {"type": "float", "tolerance": 1e-7 if number in TIGHT else 1e-5}, "testCases": tests,
        "codeStubs": [{"language": language, "userSnippet": re.sub(r"# TODO: ", "# ", starter), "startSnippet": START[language], "endSnippet": END[language]}],
        "solutions": {language: solution},
    }


def main():
    source, own, target = map(pathlib.Path, sys.argv[1:4])
    taken = {problem[key] for problem in json.loads(own.read_text()) for key in ("title", "slug")}
    problems, failed = [], 0
    for folder in sorted(source.glob("0*/*/")):
        try:
            problem = convert(folder, source / "solutions")
        except Exception as error:
            failed += 1
            print(f"FAIL {folder.name}: {type(error).__name__}: {error}")
            continue
        if problem["title"] in taken or problem["slug"] in taken:
            problem.update(title=f"{problem['title']} (LLM Course)", slug=f"{problem['slug']}-llm-course")
        problems.append(problem)
    print(f"{len(problems)} problems, {sum(len(problem['testCases']) for problem in problems)} tests, {failed} failed")
    if not failed: target.write_text(json.dumps(problems, indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
