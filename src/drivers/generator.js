// Python code that makes inputs of tests, for the format that the drivers read. It runs in the
// sandbox of the evaluator, because a person or an AI model has written parts of it.

/** How a value is written for the drivers, like toStdin in scripts/leetcode/literals.js. Refuses what other languages can't read. */
const WRITE_ARGUMENTS = `def _fail(value, kind):
    raise ValueError(f"{str(value)[:60]!r} is not a valid {kind}")

def _is_int(value, bits):
    return isinstance(value, int) and not isinstance(value, bool) and -2 ** (bits - 1) <= value < 2 ** (bits - 1)

def _is_tree(values):
    if not all(value is None or _is_int(value, 32) for value in values):
        return False
    if values and values[0] is None:
        return False
    slots = 1
    for value in values:
        if slots == 0:
            return False
        slots += -1 if value is None else 1
    return True

_VALID = {
    "int": lambda value: _is_int(value, 32),
    "long": lambda value: _is_int(value, 64),
    "double": lambda value: _is_int(value, 53) or (isinstance(value, float) and math.isfinite(value)),
    "bool": lambda value: isinstance(value, bool),
    "char": lambda value: isinstance(value, str) and len(value) == 1 and "!" <= value <= "~",
    "string": lambda value: isinstance(value, str) and all(" " <= c <= "~" for c in value) and value == value.strip(),
}

def _write(value, kind):
    if kind == "ListNode":
        kind = "int[]"
    if kind == "TreeNode":
        if not isinstance(value, (list, tuple)) or not _is_tree(value):
            _fail(value, "TreeNode, which is a list in level order with None for missing children")
        value = list(value)
        while value and value[-1] is None:
            value.pop() # missing children at the end are left out
        return f"{len(value)}\\n" + " ".join("null" if item is None else str(item) for item in value)
    if kind.endswith("[]"):
        if not isinstance(value, (list, tuple)):
            _fail(value, kind)
        inner = kind[:-2]
        has_own_lines = inner.endswith("[]") or inner in ("string", "ListNode", "TreeNode")
        if not value and has_own_lines:
            return "0"
        return f"{len(value)}\\n" + ("\\n" if has_own_lines else " ").join(_write(item, inner) for item in value)
    if not _VALID[kind](value):
        _fail(value, kind)
    return str(value).lower() if kind == "bool" else str(value)

_inputs = []

def test(*args):
    if len(args) != len(_TYPES):
        raise ValueError(f"test() needs {len(_TYPES)} arguments, but got {len(args)}")
    _inputs.append("\\n".join(_write(value, kind) for value, kind in zip(args, _TYPES)))
`;

/** A string in Python, too. */
const literal = value => JSON.stringify(JSON.stringify(value));

/** One program for all generators. It reads the number of one, and prints the input that it makes. Always the same one, although it may be random. */
function toGeneratorProgram(signature, codes) {
    return `import collections, contextlib, io, itertools, json, math, random, string, sys

_TYPES = json.loads(${literal(signature?.params.map(({ type }) => type) ?? null)})
_CODES = json.loads(${literal(codes)})

${signature ? WRITE_ARGUMENTS : ''}
def _main():
    number = int(sys.stdin.readline())
    random.seed(number)
    names = {name: globals()[name] for name in ("collections", "itertools", "math", "random", "string", "test") if name in globals()}
    printed = io.StringIO()
    try:
        with contextlib.redirect_stdout(printed):
            exec(compile(_CODES[number], "generator.py", "exec"), {"__name__": "__main__", **names})
        if _TYPES is None:
            return printed.getvalue().rstrip("\\n")
        if len(_inputs) != 1:
            raise ValueError(f"test() has to be called once, not {len(_inputs)} times")
        return _inputs[0]
    except MemoryError:
        raise
    except BaseException as error:
        sys.exit(f"{type(error).__name__}: {error}"[:500])

print(_main())
`;
}

module.exports = { toGeneratorProgram };
