const { lines, uses } = require('./common');

function driver(signature, sortOutput) {
    const list = uses(signature, 'ListNode');
    const tree = uses(signature, 'TreeNode');
    const { name, params, returns } = signature;
    return {
        startSnippet: lines(
            `import bisect, collections, functools, heapq, itertools, math, operator, random, re, string, sys
from bisect import *
from collections import *
from functools import *
from heapq import *
from itertools import *
from math import *
from operator import *
from typing import *
from builtins import pow

sys.setrecursionlimit(50000)`,
            list && `
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next`,
            tree && `
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right`
        ),
        endSnippet: lines(
            `def _line():
    return sys.stdin.readline().rstrip("\\r\\n")

_PARSE = {"int": int, "long": int, "double": float, "char": str, "bool": lambda text: text == "true"}

def _read(kind):
    if isinstance(kind, list):
        n = int(_line())
        if isinstance(kind[0], str) and kind[0] in _PARSE:
            return [_PARSE[kind[0]](item) for item in _line().split()]
        return [_read(kind[0]) for _ in range(n)]`,
            list && `    if kind == "ListNode":
        head = None
        for value in reversed(_read(["int"])):
            head = ListNode(value, head)
        return head`,
            tree && `    if kind == "TreeNode":
        _line()
        nodes = [None if value == "null" else TreeNode(int(value)) for value in _line().split()]
        children = iter(nodes[1:])
        for node in nodes:
            if node:
                node.left = next(children, None)
                node.right = next(children, None)
        return nodes[0] if nodes else None`,
            `    return _PARSE[kind](_line()) if kind in _PARSE else _line()

def _write(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):
        return '"' + value.replace("\\\\", "\\\\\\\\").replace('"', '\\\\"') + '"'
    if isinstance(value, (list, tuple)):
        return "[" + ",".join(map(_write, value)) + "]"`,
            list && `    if isinstance(value, ListNode):
        values = []
        while value:
            values.append(str(value.val))
            value = value.next
        return "[" + ",".join(values) + "]"`,
            tree && `    if isinstance(value, TreeNode):
        nodes = [value]
        for node in nodes:
            if node:
                nodes += [node.left, node.right]
        while nodes[-1] is None:
            nodes.pop()
        return "[" + ",".join(str(node.val) if node else "null" for node in nodes) + "]"`,
            `    return "null" if value is None else str(value)

if __name__ == "__main__":
    _args = [_read(kind) for kind in ${JSON.stringify(params.map(param => param.type))}]
    _answer = Solution().${name}(*_args)`,
            sortOutput && '    _answer = sorted(_answer)  # any order is accepted',
            ['string', 'char'].includes(returns) ? '    print(_answer)'
                : ['ListNode', 'TreeNode'].includes(returns) ? '    print("[]" if _answer is None else _write(_answer))'
                    : '    print(_write(_answer))'
        )
    };
}

module.exports = {
    datasetKey: 'python3',
    addPlaceholder: stub => `${stub}\n        # Write your code here\n        pass`,
    driver,
    required: true,
    solutionExtension: 'py',
    prepareSolution: code => `from string import ascii_lowercase, ascii_uppercase\n${code}`,
    image: 'python:3.12-slim',
    runner: ['python3', '/runners/runner.py', 'PYTHON', '2'],
    shards: 1
};
