"""Reads the problems in source/*.md, and has the code around their solutions. See README.md."""
import json
import re

# What an argument is, and what it is called in the code that users start with, in NumPy and PyTorch.
# Everything else, such as int, str or list, stays what JSON makes of it.
KINDS = {
    "array": ("np.ndarray", "torch.Tensor"),
    "ints": ("np.ndarray", "torch.Tensor"),
    "bools": ("np.ndarray", "torch.Tensor"),
    "arrays": ("List[np.ndarray]", "List[torch.Tensor]"),
    "weights": ("Dict[str, np.ndarray]", "Dict[str, torch.Tensor]"),
    "model": ("Model", "Model"),
    "models": ("List[Model]", "List[Model]"),
}

IMPORTS = """import collections, functools, heapq, itertools, json, math, random, re, string, sys
from typing import *
"""

STDOUT = "\n_stdout, sys.stdout = sys.stdout, sys.stderr # so that a solution can print something, too\n"

START = {
    "PYTHON": IMPORTS + "\nimport numpy as np\n" + STDOUT,
    "PYTORCH": IMPORTS + """
import torch
import torch.nn as nn
import torch.nn.functional as F

torch.set_default_dtype(torch.float64)
torch.manual_seed(0)
""" + STDOUT,
}

END = {
    "PYTHON": """
_TYPES = {"array": np.float64, "ints": np.int64, "bools": np.bool_}
_tensor = lambda value, kind: np.array(value, dtype=_TYPES[kind])
_is_tensor = lambda value: isinstance(value, (np.ndarray, np.generic))
""",
    "PYTORCH": """
_TYPES = {"array": torch.float64, "ints": torch.int64, "bools": torch.bool}
_tensor = lambda value, kind: torch.tensor(value, dtype=_TYPES[kind])
_is_tensor = lambda value: isinstance(value, torch.Tensor)
""",
}

# Stands in for a language model, which would cost money and answer differently each time.
# Only in the code of problems that have one as an argument.
MODEL = '''
class Model:
    """A fake language model. `replies` is a list, used one after the other, or a dictionary: the
    reply is then that of its first key which is in the prompt, or that of "" if there is none."""
    def __init__(self, replies):
        self._replies, self.calls = replies, 0

    def ask(self, prompt: str) -> str:
        self.calls += 1
        if isinstance(self._replies, list):
            if self.calls > len(self._replies): raise RuntimeError("The model was asked too often")
            reply = self._replies[self.calls - 1]
        else:
            reply = next((reply for key, reply in self._replies.items() if key and key in prompt), self._replies.get("", ""))
        if reply == "<error>": raise ConnectionError("The model can't be reached")
        return reply
'''

RUN = """
def _read(kind, line):
    value = json.loads(line)
    if kind in _TYPES: return _tensor(value, kind)
    if kind == "arrays": return [_tensor(item, "array") for item in value]
    if kind == "weights": return {name: _tensor(item, "array") for name, item in value.items()}
    return value

def _plain(value):
    if _is_tensor(value): return value.tolist()
    if isinstance(value, (list, tuple)): return [_plain(item) for item in value]
    if isinstance(value, dict): return {str(name): _plain(item) for name, item in value.items()}
    return value

if __name__ == "__main__":
    _args = [_read(kind, line) for kind, line in zip(%s, sys.stdin)]
    print(json.dumps(_plain(%s(*_args)), separators=(",", ":")), file=_stdout)
"""

LIBRARIES = {"PYTHON": "import numpy as np", "PYTORCH": "import torch"}


def slugify(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")


def parse_signature(text):
    """softmax(x: array, axis: int) -> array"""
    name, params, returns = re.fullmatch(r"(\w+)\((.*)\) -> (.+)", text.strip()).groups()
    return name, [tuple(part.strip() for part in param.split(":")) for param in re.split(r",\s*(?=\w+:)", params)], returns


def stub(language, signature):
    name, params, returns = signature
    column = 0 if language == "PYTHON" else 1
    # "tuple(array, float)" is also possible
    typed = lambda kind: re.sub(r"\w+", lambda word: KINDS.get(word[0], (word[0],) * 2)[column], kind) if kind not in KINDS else KINDS[kind][column]
    typed_params = ", ".join(f"{param}: {typed(kind)}" for param, kind in params)
    return f"{LIBRARIES[language]}\n\ndef {name}({typed_params}) -> {typed(returns)}:\n    # Write your code here\n    pass"


def around(language, signature):
    name, params, _ = signature
    if any(kind in ("model", "models") for _, kind in params):
        run = RUN.replace('    return value\n\ndef _plain', '    if kind == "model": return Model(value)\n    if kind == "models": return [Model(item) for item in value]\n    return value\n\ndef _plain')
        return START[language] + MODEL, END[language] + run % (json.dumps([kind for _, kind in params]), name)
    return START[language], END[language] + RUN % (json.dumps([kind for _, kind in params]), name)


def parse(text):
    """All problems of one file. Each starts with a line of ===, and its parts with a line of ---."""
    for block in re.split(r"^=== ", text, flags=re.M)[1:]:
        head, _, rest = block.partition("\n")
        title, difficulty, tags, signature = [part.strip() for part in head.split(" | ")]
        statement, *parts = re.split(r"^--- (\w+)[ \t]*\n?", rest, flags=re.M)
        parts = dict(zip(parts[::2], (part.strip("\n") for part in parts[1::2])))
        yield {
            "title": title, "slug": slugify(title), "difficulty": difficulty, "tags": [tag.strip() for tag in tags.split(",")],
            "signature": parse_signature(signature), "statement": statement.strip(), **parts,
        }
