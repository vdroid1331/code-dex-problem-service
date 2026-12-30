// How to compare the answers of problems with several right ones. The README of this service says what a checker is.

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

module.exports = {
    float: { type: 'float', tolerance: 1e-5 },
    unordered: { type: 'unordered' },

    // Any index of the number that comes more often, or -1
    majorityIndex: custom(`
def _check(input, expected, actual):
    numbers = json.loads(input) if input.lstrip().startswith("[") else list(map(int, input.split()))[1:]
    index = int(actual)
    if int(expected) == -1 or index == -1:
        return index == int(expected)
    return 0 <= index < len(numbers) and 2 * numbers.count(numbers[index]) > len(numbers)
`),

    // Lists in any order, with their items in any order
    unorderedLists: custom(`
def _check(input, expected, actual):
    key = lambda text: sorted(sorted(items) for items in json.loads(text))
    return key(actual) == key(expected)
`),
    // The order of the lists counts, but not that of their items
    listsOfUnordered: custom(`
def _check(input, expected, actual):
    key = lambda text: [sorted(items) for items in json.loads(text)]
    return key(actual) == key(expected)
`),

    validParentheses: custom(`
def _check(input, expected, actual):
    text, rest = actual.strip(), iter(input.strip())
    depth = 0
    for char in text:
        depth += (char == "(") - (char == ")")
        if depth < 0:
            return False
    return depth == 0 and len(text) == len(expected.strip()) and all(char in rest for char in text)
`),
    boardPath: custom(`
def _check(input, expected, actual):
    path, target = actual.strip(), input.strip()
    if len(path) != len(expected.strip()):
        return False
    row, column, typed = 0, 0, ""
    for move in path:
        if move == "!":
            typed += chr(97 + 5 * row + column)
            continue
        down, right = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}[move]
        row, column = row + down, column + right
        if not (0 <= row < 5 and 0 <= column < 5 or (row, column) == (5, 0)):
            return False
    return typed == target
`),
    // Each value about as often as it is there. A right program fails this once in millions of runs
    randomizedCollection: custom(`
def _fair(items, picks):
    total, calls = sum(items.values()), sum(picks.values())
    return all(abs(picks[value] - calls * count / total) <= 7 * (calls * count / total * (1 - count / total)) ** 0.5 + 7 for value, count in items.items())

def _check(input, expected, actual):
    calls, results = input.split("\\n")[1:], json.loads(actual)
    if len(calls) != len(results):
        return False
    items, picks = Counter(), Counter()
    for call, result in zip(calls, results):
        name, *value = call.split()
        if name == "getRandom":
            if type(result) is not int or not items[result]:
                return False
            picks[result] += 1
            continue
        if picks and not _fair(+items, picks):
            return False
        picks = Counter()
        value = int(value[0])
        if result is not ((items[value] == 0) if name == "insert" else (items[value] > 0)):
            return False
        items[value] = max(0, items[value] + (1 if name == "insert" else -1))
    return not picks or _fair(+items, picks)
`),
    // Each value about as often at each place
    shuffled: custom(`
def _check(input, expected, actual):
    lines = input.split("\\n")
    numbers, calls, results = list(map(int, lines[1].split())), lines[3:], json.loads(actual)
    if len(calls) != len(results):
        return False
    shuffles = [result for call, result in zip(calls, results) if call.strip() == "shuffle"]
    if any(result != numbers for call, result in zip(calls, results) if call.strip() == "reset"):
        return False
    if any(sorted(result) != sorted(numbers) for result in shuffles):
        return False
    mean = len(shuffles) / len(numbers)
    most = 7 * (mean * (1 - 1 / len(numbers))) ** 0.5 + 7
    counts = Counter((i, value) for result in shuffles for i, value in enumerate(result))
    return all(abs(counts[i, value] - mean) <= most for i in range(len(numbers)) for value in numbers)
`),
    smallestTeam: custom(`
def _check(input, expected, actual):
    team = json.loads(actual)
    lines = iter(input.split("\\n"))
    read = lambda: [next(lines).strip() for _ in range(int(next(lines)))]
    skills = read()
    people = [read() for _ in range(int(next(lines)))]
    if len(team) != len(json.loads(expected)) or not all(type(i) is int and 0 <= i < len(people) for i in team):
        return False
    return set(skills) <= {skill for i in team for skill in people[i]}
`),
    grayCircle: custom(`
def _check(input, expected, actual):
    n, start = map(int, input.split())
    numbers = json.loads(actual)
    if sorted(numbers) != list(range(2 ** n)) or numbers[0] != start:
        return False
    return all(bin(a ^ b).count("1") == 1 for a, b in zip(numbers, numbers[1:] + numbers[:1]))
`),
    advantage: custom(`
def _check(input, expected, actual):
    lines = input.split("\\n")
    first, second, numbers = lines[1].split(), list(map(int, lines[3].split())), json.loads(actual)
    wins = lambda items: sum(a > b for a, b in zip(items, second))
    return sorted(numbers) == sorted(map(int, first)) and wins(numbers) == wins(json.loads(expected))
`),
    fairSwap: custom(`
def _check(input, expected, actual):
    lines = input.split("\\n")
    alice, bob = (list(map(int, lines[i].split())) for i in (1, 3))
    a, b = json.loads(actual)
    return a in alice and b in bob and sum(alice) - a + b == sum(bob) - b + a
`),
    dryLakes: custom(`
def _check(input, expected, actual):
    rains, days = list(map(int, input.split("\\n")[1].split())), json.loads(actual)
    if json.loads(expected) == []:
        return days == []
    full = set()
    if len(days) != len(rains):
        return False
    for rain, day in zip(rains, days):
        if rain == 0:
            if type(day) is not int or day < 1:
                return False
            full.discard(day)
        elif day != -1 or rain in full:
            return False
        else:
            full.add(rain)
    return True
`),
    smallestProduct: custom(`
def _value(text):
    before, rest = text.split("(")
    inside, after = rest.split(")")
    left, right = inside.split("+")
    return int(before or 1) * (int(left) + int(right)) * int(after or 1)

def _check(input, expected, actual):
    text = actual.strip()
    return text.replace("(", "").replace(")", "") == input.strip() and _value(text) == _value(expected.strip())
`),

    courseOrder: custom(`
def _check(input, expected, actual):
    order = json.loads(actual)
    if json.loads(expected) == []:
        return order == []
    numbers = list(map(int, input.split()))
    if sorted(order) != list(range(numbers[0])):
        return False
    place = {course: i for i, course in enumerate(order)}
    pairs = numbers[2:]
    return all(place[pairs[i + 2]] < place[pairs[i + 1]] for i in range(0, len(pairs), 3))
`),
    alienOrder: custom(`
def _check(input, expected, actual):
    order, expected = actual.strip(), expected.strip()
    if not expected:
        return not order
    words = input.split("\\n")[1:]
    if sorted(order) != sorted(set("".join(words))):
        return False
    keys = [[order.index(letter) for letter in word] for word in words]
    return keys == sorted(keys)
`),
    matrixWithConditions: custom(`
def _check(input, expected, actual):
    matrix = json.loads(actual)
    if json.loads(expected) == []:
        return matrix == []
    lines = input.split("\\n")
    k = int(lines[0])
    if len(matrix) != k or any(len(row) != k for row in matrix):
        return False
    if sorted(value for row in matrix for value in row) != [0] * (k * k - k) + list(range(1, k + 1)):
        return False
    places = {value: (i, j) for i, row in enumerate(matrix) for j, value in enumerate(row) if value}
    position = 1
    for axis in (0, 1):
        count = int(lines[position])
        for line in lines[position + 2:position + 2 * count + 1:2]:
            first, second = map(int, line.split())
            if places[first][axis] >= places[second][axis]:
                return False
        position += 2 * count + 1
    return True
`),
    noNeighbors: custom(`
def _check(input, expected, actual):
    text = actual.strip()
    if not expected.strip():
        return not text
    return Counter(text) == Counter(input.strip()) and all(a != b for a, b in zip(text, text[1:]))
`),
    happyString: custom(`
def _check(input, expected, actual):
    text = actual.strip()
    most = dict(zip("abc", map(int, input.split())))
    return (len(text) == len(expected.strip()) and all(text.count(letter) <= most.get(letter, 0) for letter in set(text))
        and not any(letter * 3 in text for letter in "abc"))
`),
    byFrequency: custom(`
def _check(input, expected, actual):
    text = actual.strip()
    counts = Counter(input.strip())
    if Counter(text) != counts:
        return False
    position, last = 0, len(text)
    while position < len(text):
        count = counts[text[position]]
        if count > last or text[position:position + count] != text[position] * count:
            return False
        position, last = position + count, count
    return True
`),
    groupedOrder: custom(`
def _check(input, expected, actual):
    order = json.loads(actual)
    if json.loads(expected) == []:
        return order == []
    lines = input.split("\\n")
    n, groups = int(lines[0]), list(map(int, lines[3].split()))
    if sorted(order) != list(range(n)):
        return False
    place = {item: i for i, item in enumerate(order)}
    position = 5
    for item in range(n):
        if any(place[before] > place[item] for before in map(int, lines[position + 1].split())):
            return False
        position += 2
    for group in set(groups) - {-1}:
        places = [place[item] for item in range(n) if groups[item] == group]
        if max(places) - min(places) + 1 != len(places):
            return False
    return True
`),
    balancedTree: custom(`${READ_TREE}
def _height(node):
    if not node:
        return 0
    left, right = _height(node[1]), _height(node[2])
    if abs(left - right) > 1:
        raise ValueError("not balanced")
    return 1 + max(left, right)

def _check(input, expected, actual):
    root = _tree(actual)
    _height(root)
    return _inorder(root) == list(map(int, input.split()))[1:]
`),
    searchTree: custom(`${READ_TREE}
def _check(input, expected, actual):
    return _inorder(_tree(actual)) == sorted(_inorder(_tree(expected)))
`),
    divisibleSubset: custom(`
def _check(input, expected, actual):
    items = sorted(json.loads(actual))
    if len(items) != len(json.loads(expected)) or len(set(items)) != len(items):
        return False
    return set(items) <= set(map(int, input.split("\\n")[1].split())) and all(b % a == 0 for a, b in zip(items, items[1:]))
`),
    supersequence: custom(`
def _check(input, expected, actual):
    text = actual.strip()
    def has(part):
        letters = iter(text)
        return all(letter in letters for letter in part)
    return len(text) == len(expected.strip()) and all(map(has, input.split()))
`),
    smallestPairs: custom(`
def _check(input, expected, actual):
    pairs, wanted = json.loads(actual), json.loads(expected)
    lines = input.split("\\n")
    first, second = Counter(map(int, lines[1].split())), Counter(map(int, lines[3].split()))
    if any(len(pair) != 2 for pair in pairs) or sorted(map(sum, pairs)) != sorted(map(sum, wanted)):
        return False
    return all(count <= first[a] * second[b] for (a, b), count in Counter(map(tuple, pairs)).items())
`),
    // Each index about as often as its weight says. A right program fails this once in millions of runs
    weightedPicks: custom(`
def _check(input, expected, actual):
    lines = input.split("\\n")
    weights, calls = list(map(int, lines[1].split())), int(lines[2])
    picks = json.loads(actual)
    if len(picks) != calls or not all(type(pick) is int and 0 <= pick < len(weights) for pick in picks):
        return False
    counts, total = Counter(picks), sum(weights)
    for index, weight in enumerate(weights):
        mean = calls * weight / total
        if abs(counts[index] - mean) > 7 * (mean * (1 - weight / total)) ** 0.5 + 7:
            return False
    return True
`),
    randomizedSet: custom(`
def _check(input, expected, actual):
    calls = input.split("\\n")[1:]
    results = json.loads(actual)
    if len(calls) != len(results):
        return False
    items, picks = set(), {}
    for call, result in zip(calls, results):
        name, *args = call.split()
        if name == "getRandom":
            if type(result) is not int or result not in items:
                return False
            picks.setdefault(frozenset(items) if len(items) <= 20 else None, []).append(result)
            continue
        value = int(args[0])
        if result is not (value in items if name == "remove" else value not in items):
            return False
        (items.discard if name == "remove" else items.add)(value)
    # Every item has to come up, if it was asked often enough
    return all(items is None or len(found) < 30 * len(items) or set(found) == items for items, found in picks.items())
`),
    // Results of a class. Lists among them may be in any order
    unorderedResults: custom(`
def _check(input, expected, actual):
    key = lambda text: [sorted(item) if type(item) is list else item for item in json.loads(text)]
    return key(actual) == key(expected)
`),
    phoneDirectory: custom(`
def _check(input, expected, actual):
    lines = input.split("\\n")
    calls, results = lines[2:], json.loads(actual)
    if len(calls) != len(results):
        return False
    total, used = int(lines[0]), set()
    for call, result in zip(calls, results):
        name, *args = call.split()
        if name == "get":
            if type(result) is not int or result != -1 and not 0 <= result < total or result in used or (result == -1) != (len(used) == total):
                return False
            if result != -1:
                used.add(result)
        elif name == "check":
            if result is not (int(args[0]) not in used):
                return False
        else:
            used.discard(int(args[0]))
    return True
`),
    byAbsoluteValue: custom(`
def _check(input, expected, actual):
    values = json.loads(actual)
    return sorted(values) == sorted(json.loads(expected)) and list(map(abs, values)) == sorted(map(abs, values))
`),
    wiggle: custom(`
def _check(input, expected, actual):
    values = json.loads(actual)
    return sorted(values) == sorted(json.loads(expected)) and all(a <= b if i % 2 == 0 else a >= b for i, (a, b) in enumerate(zip(values, values[1:])))
`),
    shortestSuperstring: custom(`
def _check(input, expected, actual):
    first, second = input.split("\\n")[:2]
    return len(actual.strip()) == len(expected.strip()) and first.strip() in actual and second.strip() in actual
`),
    sameOrderGrid: custom(`
def _check(input, expected, actual):
    lines = input.split("\\n")
    given = [list(map(int, line.split())) for line in lines[2:2 * int(lines[0]) + 1:2]]
    grid = json.loads(actual)
    if [len(row) for row in grid] != [len(row) for row in given] or not all(type(value) is int and value > 0 for row in grid for value in row):
        return False
    if max(map(max, grid)) != max(map(max, json.loads(expected))):
        return False
    for before, after in [*zip(given, grid), *zip(zip(*given), zip(*grid))]:
        values = [value for _, value in sorted(zip(before, after))]
        if any(a >= b for a, b in zip(values, values[1:])):
            return False
    return True
`),
    abbreviation: custom(`
import re

def _check(input, expected, actual):
    target, _, *words = input.split("\\n")
    def parts(text):
        found = re.findall("[a-z]|[1-9][0-9]*", text)
        if "".join(found) != text:
            raise ValueError("no abbreviation")
        return found
    found = parts(actual.strip())
    def fits(word):
        at = 0
        for part in found:
            if part.isdigit():
                at += int(part)
            elif word[at:at + 1] != part:
                return False
            else:
                at += 1
        return at == len(word)
    return len(found) == len(parts(expected.strip())) and fits(target) and not any(map(fits, words))
`),
    encodedString: custom(`
import re

def _check(input, expected, actual):
    text = actual.strip()
    if len(text) != len(expected.strip()):
        return False
    while "[" in text:
        text, count = re.subn(r"([0-9]{1,3})\\[([a-z]*)\\]", lambda match: match[2] * int(match[1]), text)
        if count == 0:
            return False
    return text == input.split("\\n")[0].strip()
`),
    redTriangle: custom(`
def _check(input, expected, actual):
    n = int(input.split()[0])
    red = {(i, j) for i, j in json.loads(actual)}
    if len(red) != len(json.loads(actual)) or len(red) != len(json.loads(expected)) or not all(1 <= i <= n and 1 <= j < 2 * i for i, j in red):
        return False
    def near(i, j):
        for a, b in ((i, j - 1), (i, j + 1), (i + 1, j + 1) if j % 2 else (i - 1, j - 1)):
            if 1 <= a <= n and 1 <= b < 2 * a:
                yield a, b
    waiting = list(red)
    while waiting:
        for cell in near(*waiting.pop()):
            if cell not in red and sum(other in red for other in near(*cell)) > 1:
                red.add(cell)
                waiting.append(cell)
    return len(red) == n * n
`),
    gridPath: custom(`
def _check(input, expected, actual):
    path = json.loads(actual)
    if json.loads(expected) == []:
        return path == []
    lines = input.split("\\n")
    grid = [list(map(int, line.split())) for line in lines[2:2 * int(lines[0]) + 1:2]]
    if sorted(map(tuple, path)) != [(i, j) for i, row in enumerate(grid) for j in range(len(row))]:
        return False
    if any(abs(a - c) + abs(b - d) != 1 for (a, b), (c, d) in zip(path, path[1:])):
        return False
    numbers = [grid[i][j] for i, j in path if grid[i][j]]
    return numbers == sorted(numbers)
`),
    similarPath: custom(`
def _check(input, expected, actual):
    lines = input.split("\\n")
    n, count = int(lines[0]), int(lines[1])
    roads = {frozenset(map(int, line.split())) for line in lines[3:2 * count + 3:2]}
    names = lines[2 * count + 3:2 * count + 3 + n]
    target = lines[2 * count + 4 + n:]
    path, best = json.loads(actual), json.loads(expected)
    if len(path) != len(best) or not all(type(city) is int and 0 <= city < n for city in path):
        return False
    if any(frozenset(pair) not in roads for pair in zip(path, path[1:])):
        return False
    cost = lambda cities: sum(names[city].strip() != name.strip() for city, name in zip(cities, target))
    return cost(path) == cost(best)
`),
    knightsTour: custom(`
def _check(input, expected, actual):
    rows, columns, row, column = map(int, input.split())
    board = json.loads(actual)
    if len(board) != rows or any(len(line) != columns for line in board):
        return False
    places = {value: (i, j) for i, line in enumerate(board) for j, value in enumerate(line)}
    if sorted(places) != list(range(rows * columns)) or places[0] != (row, column):
        return False
    way = [places[i] for i in range(rows * columns)]
    return all({abs(a - c), abs(b - d)} == {1, 2} for (a, b), (c, d) in zip(way, way[1:]))
`),
    apart: custom(`
def _check(input, expected, actual):
    letters, k = input.split("\\n")[:2]
    found = actual.strip()
    if expected.strip() == "":
        return found == ""
    last = {}
    for i, letter in enumerate(found):
        if i - last.get(letter, -len(found) - 1) < int(k):
            return False
        last[letter] = i
    return Counter(found) == Counter(letters.strip())
`),
    // Seen from the middle of the tree, the last ones are the deepest nodes of all other branches
    lastMarked: custom(`
def _walk(near, starts):
    """Returns the nodes from near to far, with their distance, the one before and their branch."""
    seen = {node: (0, None, branch) for node, branch in starts}
    order = list(seen)
    for node in order:
        distance, _, branch = seen[node]
        for other in near[node]:
            if other not in seen:
                seen[other] = (distance + 1, node, other if branch is None else branch)
                order.append(other)
    return order, seen

def _check(input, expected, actual):
    lines = input.split("\\n")
    edges = [tuple(map(int, line.split())) for line in lines[2:2 * int(lines[0]) + 1:2]]
    near = [[] for _ in range(len(edges) + 1)]
    for a, b in edges:
        near[a].append(b)
        near[b].append(a)
    last = json.loads(actual)
    if len(last) != len(near) or not all(type(node) is int and 0 <= node < len(near) for node in last):
        return False
    order, seen = _walk(near, [(_walk(near, [(0, None)])[0][-1], None)])
    path = [order[-1]]
    while seen[path[-1]][1] is not None:
        path.append(seen[path[-1]][1])
    half = (len(path) - 1) // 2
    middle = [(path[half], None)] if len(path) % 2 else [(path[half], 1), (path[half + 1], 2)]
    _, seen = _walk(near, middle)
    return all(seen[node][0] == half and seen[node][2] != seen[i][2] for i, node in enumerate(last))
`)
};
