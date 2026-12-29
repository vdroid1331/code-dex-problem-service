// How to compare outputs of problems with several right answers whose statement doesn't say so in
// a way that convert.js notices. See the README of this service for what a checker is.

const custom = code => ({ type: 'custom', code: code.trim() });

const CHECKERS = {
    'the-k-strongest-values-in-an-array': { type: 'unordered' },

    'longest-palindromic-substring': custom(`
def check(input, expected, actual):
    found = actual.strip()
    return len(found) == len(expected.strip()) and found == found[::-1] and found in input
`),

    'find-a-peak-element-ii': custom(`
import json

def check(input, expected, actual):
    numbers = iter(map(int, input.split()))
    grid = [[next(numbers) for _ in range(next(numbers))] for _ in range(next(numbers))]
    try:
        row, column = json.loads(actual)
        if type(row) is not int or type(column) is not int:
            return False
    except (ValueError, TypeError):
        return False
    if not (0 <= row < len(grid) and 0 <= column < len(grid[0])):
        return False
    around = [(row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1)]
    return all(grid[i][j] < grid[row][column] for i, j in around if 0 <= i < len(grid) and 0 <= j < len(grid[0]))
`),

    // Any search tree with the values that are left
    'delete-node-in-a-bst': custom(`
import json

def check(input, expected, actual):
    try:
        items = json.loads(actual)
        if not isinstance(items, list) or any(type(item) is not int for item in items if item is not None):
            return False
    except ValueError:
        return False
    if sorted(item for item in items if item is not None) != sorted(item for item in json.loads(expected) if item is not None):
        return False
    if not items:
        return True
    if items[0] is None:
        return False
    # Each node with the limits of its values
    nodes = [(items[0], float("-inf"), float("inf"))]
    position = 1
    for value, low, high in nodes:
        if not low < value < high:
            return False
        for limits in ((low, value), (value, high)):
            if position < len(items) and items[position] is not None:
                nodes.append((items[position], *limits))
            position += 1
    return len(nodes) == sum(item is not None for item in items)
`)
};

module.exports = CHECKERS;
