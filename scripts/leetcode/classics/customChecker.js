// What custom checkers are made of. The README of this service says what a checker is.

/** `code` defines _check(input, expected, actual). An answer that it can't read is wrong. */
const custom = code => ({ type: 'custom', code: `import json
from collections import Counter

${code.trim()}

def check(input, expected, actual):
    try:
        return bool(_check(input, expected, actual))
    except (ValueError, TypeError, IndexError, KeyError, AttributeError):
        return False
` });

const READ_TREE = `
def _tree(text):
    """Returns nested tuples (value, left, right) from level order."""
    items = json.loads(text)
    if not all(item is None or type(item) is int for item in items):
        raise ValueError("not a tree")
    if not items:
        return None
    nodes = [[value, None, None] if value is not None else None for value in items]
    children = iter(nodes[1:])
    for node in nodes:
        if node:
            node[1], node[2] = next(children, None), next(children, None)
    if next(children, None):
        raise ValueError("a node without a parent")
    return nodes[0]

def _inorder(root):
    values, left = [], []
    while root or left:
        while root:
            left.append(root)
            root = root[1]
        root = left.pop()
        values.append(root[0])
        root = root[2]
    return values
`;

module.exports = { custom, READ_TREE };
