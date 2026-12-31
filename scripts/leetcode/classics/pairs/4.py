# == remove-9
# -- simple
class Solution:
    def newInteger(self, n):
        assert n <= 100000
        x = 0
        while n:
            x += 1
            n -= "9" not in str(x)
        return x
# == minimum-threshold-for-inversion-pairs-count
# -- simple
class Solution:
    def minThreshold(self, nums, k):
        gaps = sorted(a - b for a, b in combinations(nums, 2) if a > b)
        return gaps[k - 1] if k <= len(gaps) else -1
# == range-xor-queries-with-subarray-reversals
# -- simple
class Solution:
    def getResults(self, nums, queries):
        answer = []
        for kind, a, b in queries:
            if kind == 1:
                nums[a] = b
            elif kind == 2:
                answer.append(reduce(operator.xor, nums[a:b + 1]))
            else:
                nums[a:b + 1] = nums[a:b + 1][::-1]
        return answer
# == power-update-after-k-th-largest-insertion-ii
# -- simple
class Solution:
    def powerUpdate(self, nums, p, queries):
        answer = []
        for value, k in queries:
            nums = nums + [value]
            p = pow(p, sorted(nums, reverse=True)[k - 1], 10 ** 9 + 7)
            answer.append(p)
        return answer
# == once-twice
class Solution:
    def onceTwice(self, nums):
        counts = Counter(nums)
        return [next(x for x in counts if counts[x] == 1), next(x for x in counts if counts[x] == 2)]
# -- simple
class Solution:
    def onceTwice(self, nums):
        return [next(x for x in nums if nums.count(x) == times) for times in (1, 2)]
# == subarrays-with-xor-at-least-k
class Solution:
    def countXorSubarrays(self, nums, k):
        sums = [0, *accumulate(nums, operator.xor)]
        total = 0
        # Either the xor is k, or it is larger from some bit on
        for bit in range(-1, 31):
            if bit >= 0 and k >> bit & 1:
                continue
            shift = max(bit, 0)
            wanted = k >> shift | (bit >= 0)
            count = Counter()
            for x in sums:
                x >>= shift
                total += count[x ^ wanted]
                count[x] += 1
        return total
# -- simple
class Solution:
    def countXorSubarrays(self, nums, k):
        n = len(nums)
        return sum(reduce(operator.xor, nums[i:j]) >= k for i in range(n) for j in range(i + 1, n + 1))
# == determine-if-a-simple-graph-exists
class Solution:
    def simpleGraphExists(self, degrees):
        n = len(degrees)
        if sum(degrees) % 2:
            return False
        items = sorted(degrees, reverse=True)
        return all(sum(items[:k]) <= k * (k - 1) + sum(min(k, x) for x in items[k:]) for k in range(1, n + 1))
# -- simple
class Solution:
    def simpleGraphExists(self, degrees):
        items = sorted(degrees, reverse=True)
        while items and items[0] > 0:
            first = items.pop(0)
            if first > len(items) or items[first - 1] == 0:
                return False
            items = sorted([x - 1 for x in items[:first]] + items[first:], reverse=True)
        return True
# == lexicographically-smallest-string-after-reverse-ii
class Solution:
    def lexSmallest(self, s):
        first = min(s)
        best = min(s[:i + 1][::-1] + s[i + 1:] for i, letter in enumerate(s) if letter == first)
        for i in range(len(s)):
            if s[i] >= s[-1]:
                best = min(best, s[:i] + s[i:][::-1])
                if s[i] > s[-1]:
                    break  # any later change is worse
        return best
# -- simple
class Solution:
    def lexSmallest(self, s):
        return min([s[:k][::-1] + s[k:] for k in range(1, len(s) + 1)] + [s[:-k] + s[-k:][::-1] for k in range(1, len(s) + 1)])
# == number-of-ways-to-paint-sheets
class Solution:
    def numberOfWays(self, n, limit):
        items = sorted(min(x, n - 1) for x in limit)
        sums = [0, *accumulate(items)]
        total = 0
        for i, x in enumerate(items):
            # The partners with x + other >= n, except for the color itself
            at = bisect_left(items, n - x)
            count = len(items) - at
            total += sums[-1] - sums[at] + count * (x - n + 1)
            if i >= at:
                total -= 2 * x - n + 1
        return total % (10 ** 9 + 7)
# -- simple
class Solution:
    def numberOfWays(self, n, limit):
        assert n <= 1000
        m = len(limit)
        return sum(first <= limit[i] and n - first <= limit[j] for i in range(m) for j in range(m) if i != j for first in range(1, n)) % (10 ** 9 + 7)
# == number-of-zigzag-arrays-iii
class Solution:
    def zigZagArrays(self, n, l, r):
        mod, width = 10 ** 9 + 7, r - l + 1
        def count(m):
            """The number for m different values, from those that end by going up."""
            ways = [1] * m
            for i in range(n - 1):
                ways = [0, *accumulate(ways)][:m] if i % 2 == 0 else [0, *accumulate(ways[::-1])][:m][::-1]
                ways = [x % mod for x in ways]
            return 2 * sum(ways) % mod
        if width <= n + 1:
            return count(width)
        # It is a polynomial of degree n in the number of values
        known = [0] + [count(m) for m in range(1, n + 1)]
        size, total = len(known), 0
        for i, value in enumerate(known):
            over = under = 1
            for j in range(size):
                if i != j:
                    over = over * (width - j) % mod
                    under = under * (i - j) % mod
            total += value * over * pow(under, -1, mod)
        return total % mod
# -- simple
class Solution:
    def zigZagArrays(self, n, l, r):
        assert (r - l + 1) * n <= 3000
        size = r - l + 1
        @lru_cache(None)
        def ways(left, last, is_up):
            if left == 0:
                return 1
            return sum(ways(left - 1, x, not is_up) for x in (range(last) if is_up else range(last + 1, size)))
        return sum(ways(n - 1, x, is_up) for x in range(size) for is_up in (True, False)) % (10 ** 9 + 7)
# == minimum-partition-score-ii
class Solution:
    def minPartitionScore(self, nums, k):
        sums = [0, *accumulate(nums)]
        n = len(nums)
        best = [0] + [inf] * n
        for parts in range(1, k + 1):
            now, lines = [inf] * (n + 1), deque()
            for i in range(parts, n + 1):
                p = i - 1
                line = (-2 * sums[p], best[p] + sums[p] ** 2)
                while len(lines) > 1 and (line[1] - lines[-2][1]) * (lines[-2][0] - lines[-1][0]) <= (lines[-1][1] - lines[-2][1]) * (lines[-2][0] - line[0]):
                    lines.pop()
                lines.append(line)
                x = sums[i]
                while len(lines) > 1 and lines[0][0] * x + lines[0][1] >= lines[1][0] * x + lines[1][1]:
                    lines.popleft()
                now[i] = lines[0][0] * x + lines[0][1] + x * x
            best = now
        return (best[n] + sums[n]) // 2
# -- simple
class Solution:
    def minPartitionScore(self, nums, k):
        n, best = len(nums), inf
        assert n <= 15
        for cuts in combinations(range(1, n), k - 1):
            parts = [sum(nums[a:b]) for a, b in zip((0, *cuts), (*cuts, n))]
            best = min(best, sum(s * (s + 1) // 2 for s in parts))
        return best
# == minimum-operations-to-make-array-modulo-alternating-ii
class Solution:
    def minOperations(self, nums, k):
        def cheapest(items):
            """The costs of the two best remainders."""
            items = sorted(x % k for x in items)
            sums, n = [0, *accumulate(items)], len(items)
            half, best = k // 2, []
            for x in range(k):
                # Those from low to high are near. The rest goes the other way around
                low, middle, high = bisect_left(items, x - half), bisect_right(items, x), bisect_right(items, x + half)
                cost = x * (middle - low) - (sums[middle] - sums[low]) + sums[high] - sums[middle] - x * (high - middle)
                cost += sums[low] + low * (k - x) + (n - high) * (k + x) - (sums[n] - sums[high])
                best = sorted(best + [(cost, x)])[:2]
            return best
        return min(a + b for a, x in cheapest(nums[::2]) for b, y in cheapest(nums[1::2]) if x != y)
# -- simple
class Solution:
    def minOperations(self, nums, k):
        assert k <= 60
        cost = lambda items, x: sum(min((value - x) % k, (x - value) % k) for value in items)
        return min(cost(nums[::2], x) + cost(nums[1::2], y) for x in range(k) for y in range(k) if x != y)
# == subtree-inversion-sum-ii
class Solution:
    def subtreeInversionSum(self, edges, nums, k):
        n = len(nums)
        near = [[] for _ in range(n)]
        for a, b in edges:
            near[a].append(b)
            near[b].append(a)
        parent, order = [-1] * n, [0]
        for node in order:
            for other in near[node]:
                if other != parent[node]:
                    parent[other] = node
                    order.append(other)
        # best[sign][d]: the largest sum when the nearest inverted node is d edges below, or at least k
        best = [[[-inf] * k + [sign * x] for sign in (1, -1)] for x in nums]
        for node in reversed(order):
            plus, minus = best[node]
            plus[0], minus[0] = max(plus[0], minus[k]), max(minus[0], plus[k])
            if node == 0:
                return max(plus)
            for above, own in zip(best[parent[node]], (plus, minus)):
                moved = [-inf] + own[:k]
                moved[k] = max(moved[k], own[k])
                joined = [-inf] * (k + 1)
                for a, x in enumerate(above):
                    if x > -inf:
                        for b in range(k - a, k + 1):
                            if x + moved[b] > joined[min(a, b)]:
                                joined[min(a, b)] = x + moved[b]
                above[:] = joined
# -- simple
class Solution:
    def subtreeInversionSum(self, edges, nums, k):
        n = len(nums)
        assert n <= 11
        away = [[0 if i == j else inf for j in range(n)] for i in range(n)]
        for a, b in edges:
            away[a][b] = away[b][a] = 1
        for m in range(n):
            for i in range(n):
                for j in range(n):
                    away[i][j] = min(away[i][j], away[i][m] + away[m][j])
        # j is in the subtree of i when i is on the way from the root to j
        above = [[i for i in range(n) if away[0][i] + away[i][j] == away[0][j]] for j in range(n)]
        best = -inf
        for mask in range(1 << n):
            chosen = [i for i in range(n) if mask >> i & 1]
            if all(away[a][b] >= k for a, b in combinations(chosen, 2)):
                best = max(best, sum(nums[j] * (-1) ** sum(mask >> i & 1 for i in above[j]) for j in range(n)))
        return best
# == finish-time-of-tasks-ii
class Solution:
    def finishTime(self, n, edges, baseTime):
        near = [[] for _ in range(n)]
        for a, b in edges:
            near[a].append(b)
            near[b].append(a)
        parent, order = [-1] * n, [0]
        for node in order:
            for other in near[node]:
                if other != parent[node]:
                    parent[other] = node
                    order.append(other)
        finish = lambda node, times: baseTime[node] + (2 * max(times) - min(times) if times else 0)
        below = [[] for _ in range(n)]
        down = [0] * n
        for node in reversed(order):
            down[node] = finish(node, below[node])
            if node:
                below[parent[node]].append(down[node])
        up, best = [None] * n, inf
        for node in order:
            times = sorted(below[node] + ([up[node]] if node else []))
            best = min(best, finish(node, times))
            for other in near[node]:
                if other != parent[node]:
                    # Only the ends matter, so the rest can stay out
                    ends = times[:2] + times[-2:] if len(times) > 4 else times[:]
                    ends.remove(down[other]) if down[other] in ends else None
                    up[other] = finish(node, ends)
        return best
# -- simple
class Solution:
    def finishTime(self, n, edges, baseTime):
        def finish(node, before):
            times = [finish(a + b - node, node) for a, b in edges if node in (a, b) and a + b - node != before]
            return baseTime[node] + (max(times) + max(times) - min(times) if times else 0)
        return min(finish(root, -1) for root in range(n))
# == valid-subarrays-with-matching-sum-digits-ii
class Solution:
    def countValidSubarrays(self, nums, x):
        groups = [[] for _ in range(10)]
        groups[0].append(0)
        total = now = 0
        for value in nums:
            now += value
            group = groups[(now - x) % 10]
            size = 1
            while x * size <= now:
                total += bisect_right(group, now - x * size) - bisect_right(group, now - (x + 1) * size)
                size *= 10
            groups[now % 10].append(now)
        return total
# -- simple
class Solution:
    def countValidSubarrays(self, nums, x):
        n = len(nums)
        sums = [str(sum(nums[i:j])) for i in range(n) for j in range(i + 1, n + 1)]
        return sum(text[0] == text[-1] == str(x) for text in sums)
# == distinct-gate-paths-to-lca
class Solution:
    def distinctPaths(self, n, parent, gates, queries):
        mod = 10 ** 9 + 7
        depth = [-1] * n
        depth[0] = 0
        for node in range(n):
            path = []
            while depth[node] < 0:
                path.append(node)
                node = parent[node]
            for i, other in enumerate(reversed(path), 1):
                depth[other] = depth[node] + i
        def up(node, ways):
            red, blue, white = gates[node]
            return parent[node], ((ways[0] * blue + ways[1] * white) % mod, (ways[1] * red + ways[0] * white) % mod)
        answer = 0
        for a, card, b, other in queries:
            first, second = (1 - card, card), (1 - other, other)
            while a != b:
                if depth[a] >= depth[b]:
                    a, first = up(a, first)
                else:
                    b, second = up(b, second)
            answer ^= sum(first) * sum(second) % mod
        return answer
# -- simple
class Solution:
    def distinctPaths(self, n, parent, gates, queries):
        def above(node):
            return [node] + (above(parent[node]) if node else [])
        def ways(node, card, goal):
            if node == goal:
                return 1
            red, blue, white = gates[node]
            return (red if card else blue) * ways(parent[node], card, goal) + white * ways(parent[node], 1 - card, goal)
        answer = 0
        for a, card, b, other in queries:
            goal = next(x for x in above(a) if x in above(b))
            answer ^= ways(a, card, goal) * ways(b, other, goal) % (10 ** 9 + 7)
        return answer
# == create-grid-with-exactly-k-paths-ii
class Solution:
    def createGrid(self, k):
        # The cell (2i, i) has 2^i ways. Where k has that bit, a row leads from there to the last column
        top = k.bit_length() - 1
        rows, columns = 2 * top + 1, top + 3
        grid = [["#"] * columns for _ in range(rows)]
        for i in range(top + 1):
            grid[2 * i][i] = "."
            if i < top:
                grid[2 * i][i + 1] = grid[2 * i + 1][i] = grid[2 * i + 1][i + 1] = "."
            if k >> i & 1:
                for c in range(i, columns):
                    grid[2 * i][c] = "."
        for row in grid:
            row[-1] = "."
        return ["".join(row) for row in grid]
# -- simple
class Solution:
    def createGrid(self, k):
        assert k <= 10
        rows, columns = 3, 4 if k > 6 else 3
        for cells in itertools.product(".#", repeat=rows * columns):
            ways = [0] * (columns + 1)
            ways[1] = 1
            for r in range(rows):
                for c in range(columns):
                    ways[c + 1] = ways[c + 1] + ways[c] if cells[r * columns + c] == "." else 0
            if ways[-1] == k:
                return ["".join(cells[r * columns:(r + 1) * columns]) for r in range(rows)]
# == minimum-operations-to-make-array-equal-iii
class Solution:
    def minOperations(self, nums):
        count = Counter(nums)
        if len(count) == 1:
            return 0
        # Any common multiple needs one step each. Only a number that is there often can be better
        n = best = len(nums)
        for goal, times in count.items():
            if goal > 1 and 2 * times > n - best + 1:
                near = sum(c for x, c in count.items() if x != goal and (x % goal == 0 or goal % x == 0))
                best = min(best, 2 * n - 2 * times - near)
        return best
# -- simple
class Solution:
    def minOperations(self, nums):
        assert max(nums) <= 24
        high = lcm(*nums) * 2
        assert high <= 3000
        def steps(x):
            """How many steps lead from x to each other number."""
            away, now = {x: 0}, [x]
            while now:
                later = []
                for y in now:
                    for other in [*range(2 * y, high + 1, y), *(y // k for k in range(2, y) if y % k == 0)]:
                        if other not in away:
                            away[other] = away[y] + 1
                            later.append(other)
                now = later
            return away
        tables = {x: steps(x) for x in set(nums)}
        return min(sum(tables[x].get(goal, inf) for x in nums) for goal in range(1, high + 1))
# == total-sum-of-interaction-cost-in-tree-groups-ii
class Solution:
    def interactionCosts(self, n, edges, group):
        near = [[] for _ in range(n)]
        for a, b in edges:
            near[a].append(b)
            near[b].append(a)
        parent, order = [-1] * n, [0]
        for node in order:
            for other in near[node]:
                if other != parent[node]:
                    parent[other] = node
                    order.append(other)
        size = Counter(group)
        below = [{} for _ in range(n)]
        cross = [0] * n  # how many pairs use the edge above the node
        total = 0
        for node in reversed(order):
            counts = below[node]
            for label, more in [(group[node], 1)]:
                old = counts.get(label, 0)
                cross[node] += (old + more) * (size[label] - old - more) - old * (size[label] - old)
                counts[label] = old + more
            if node == 0:
                break
            total += cross[node]
            above = parent[node]
            if len(below[above]) < len(counts):
                below[above], counts = counts, below[above]
                cross[above], cross[node] = cross[node], cross[above]
            for label, more in counts.items():
                old = below[above].get(label, 0)
                cross[above] += (old + more) * (size[label] - old - more) - old * (size[label] - old)
                below[above][label] = old + more
        return total
# -- simple
class Solution:
    def interactionCosts(self, n, edges, group):
        def away(a, b, before=-1):
            if a == b:
                return 0
            return min([1 + away(x + y - a, b, a) for x, y in edges if a in (x, y) and x + y - a != before], default=inf)
        return sum(away(a, b) for a, b in combinations(range(n), 2) if group[a] == group[b])
# == elevator-requests-iv
class Solution:
    def elevatorRequests(self, n, start, requests):
        latest = {}
        for arrival, floor in requests:
            latest[floor] = max(latest.get(floor, 0), arrival)
        floors = sorted(latest)
        size = len(floors)
        # Only the last visit of a floor matters, so the outer ones are done first
        now = {(0, size - 1, 0): abs(start - floors[0]), (0, size - 1, 1): abs(start - floors[-1])}
        for length in range(size, 1, -1):
            later = {}
            for (i, j, side), time in now.items():
                at = floors[j if side else i]
                time = max(time, latest[at])
                a, b = (i, j - 1) if side else (i + 1, j)
                for end, goal in enumerate((floors[a], floors[b])):
                    cost = time + abs(at - goal)
                    if cost < later.get((a, b, end), inf):
                        later[a, b, end] = cost
            now = later
        return min(max(time, latest[floors[i]]) for (i, _, _), time in now.items())
# -- simple
class Solution:
    def elevatorRequests(self, n, start, requests):
        assert len(requests) <= 7
        best = inf
        for order in permutations(requests):
            time, at = 0, start
            for arrival, floor in order:
                time = max(time + abs(at - floor), arrival)
                at = floor
            best = min(best, time)
        return best
# == valid-k-unique-subarrays-ii
class Solution:
    def validSubarrays(self, nums, k, l0, r0, q):
        n = len(nums)
        rng = random.Random(5)
        code = {x: rng.getrandbits(62) for x in set(nums)}
        odd = [0]
        for x in nums:
            odd.append(odd[-1] ^ code[x])
        answer, l, r = [], l0, r0
        for _ in range(q):
            answer.append(odd[l] == odd[r + 1] and len(set(nums[l:r + 1])) == k)
            g = l + r if answer[-1] else r - l
            l, r = sorted(((l ^ g) % n, (r ^ g) % n))
        return answer
# -- simple
class Solution:
    def validSubarrays(self, nums, k, l0, r0, q):
        answer, l, r = [], l0, r0
        while len(answer) < q:
            count = [nums[l:r + 1].count(x) for x in set(nums[l:r + 1])]
            answer.append(len(count) == k and not any(x % 2 for x in count))
            g = r + l * (1 if answer[-1] else -1)
            l, r = (l ^ g) % len(nums), (r ^ g) % len(nums)
            if l > r:
                l, r = r, l
        return answer
# == minimum-operations-to-make-xor-of-all-elements-zero
class Solution:
    def minOperations(self, nums):
        goal = reduce(operator.xor, nums)
        if goal == 0:
            return 0
        values = set(nums)
        if len(values) == 1:
            return -1
        steps, now, seen = 0, {0}, {0}
        while goal not in now:
            now = {x ^ y for x in now for y in values} - seen
            seen |= now
            steps += 1
        # With no number left over, all are needed, and then nothing can become 0
        return -1 if steps == len(nums) else steps
# -- simple
class Solution:
    def minOperations(self, nums):
        assert len(nums) <= 5
        now, seen, steps = {tuple(sorted(nums))}, set(), 0
        while now:
            if any(reduce(operator.xor, items) == 0 for items in now):
                return steps
            seen |= now
            later = set()
            for items in now:
                for i, j in permutations(range(len(items)), 2):
                    if items[i] != items[j]:
                        other = list(items)
                        other[i] ^= other[j]
                        later.add(tuple(sorted(other)))
            now = later - seen
            steps += 1
        return -1
# == best-time-to-buy-and-sell-stock-with-cooldown-ii
class Solution:
    def maxProfit(self, prices, cooldown, costs):
        best = []
        for j, price in enumerate(prices):
            now = best[-1] if best else 0
            for i in range(j):
                before = best[i - cooldown - 1] if i > cooldown else 0
                now = max(now, before + price - prices[i] - costs[j - i])
            best.append(now)
        return best[-1]
# -- simple
class Solution:
    def maxProfit(self, prices, cooldown, costs):
        n = len(prices)
        assert n <= 12
        def most(day):
            return max([0] + [prices[j] - prices[i] - costs[j - i] + most(j + cooldown + 1) for i in range(day, n) for j in range(i + 1, n)])
        return most(0)
# == minimum-operations-to-stabilize-a-binary-tree
class Solution:
    def stabilizeBinaryTree(self, root):
        order = [root]
        for node in order:
            order += [child for child in (node.left, node.right) if child]
        # The cost by the value of a node is a sum of (l - x)+ over the left heap, (x - r)+ over the right one, and a number
        costs = {}
        def add_left(cost, value):
            left, right, base = cost
            heappush(right, value)
            low = heappop(right)
            cost[2] = base + value - low
            heappush(left, -low)
        def add_right(cost, value):
            left, right, base = cost
            heappush(left, -value)
            high = -heappop(left)
            cost[2] = base + high - value
            heappush(right, high)
        for node in reversed(order):
            cost = [[], [], 0]
            for child in (node.left, node.right):
                if child:
                    left, right, base = costs.pop(id(child))
                    left, right = [x + 1 for x in left], [x + 1 for x in right]
                    if len(left) + len(right) > len(cost[0]) + len(cost[1]):
                        cost, (left, right, base) = [left, right, base], cost
                    cost[2] += base
                    for x in left:
                        add_left(cost, -x)
                    for x in right:
                        add_right(cost, x)
            add_left(cost, node.val)
            add_right(cost, node.val)
            costs[id(node)] = cost
        return costs[id(root)][2]
# -- simple
class Solution:
    def stabilizeBinaryTree(self, root):
        values = []
        def collect(node):
            if node:
                values.append(node.val)
                collect(node.left)
                collect(node.right)
        collect(root)
        low, high = min(values), max(values)
        assert high - low <= 60
        def cost(node):
            """The cost of the subtree for each value of its root."""
            total = [abs(x - node.val) for x in range(low, high + 1)]
            for child in (node.left, node.right):
                if child:
                    below = cost(child)
                    total = [x + min(below[max(0, i - 1):i + 2]) for i, x in enumerate(total)]
            return total
        return min(cost(root))
# == simulate-bomb-explosions-and-falling-boxes
class Solution:
    def finalGrid(self, grid):
        m, n = len(grid), len(grid[0])
        while True:
            now = [row[:] for row in grid]
            for r in range(m):
                for c in range(n):
                    if grid[r][c] == "*" and any(0 <= x < m and 0 <= y < n and grid[x][y] == "#" for x, y in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1))):
                        for x in range(max(0, r - 1), min(m, r + 2)):
                            for y in range(max(0, c - 1), min(n, c + 2)):
                                if now[x][y] == "#":
                                    now[x][y] = "-"
            for c in range(n):
                held = True
                for r in range(m - 1, -1, -1):
                    if now[r][c] != "#":
                        held = now[r][c] == "*"
                    elif not held:
                        now[r][c], now[r + 1][c] = "-", "#"
            if now == grid:
                return grid
            grid = now
# -- simple
class Solution:
    def finalGrid(self, grid):
        m, n = len(grid), len(grid[0])
        cells = list(itertools.product(range(m), range(n)))
        boxes = {(r, c) for r, c in cells if grid[r][c] == "#"}
        bombs = {(r, c) for r, c in cells if grid[r][c] == "*"}
        for _ in range(3 * m * n + 5):
            active = [(r, c) for r, c in bombs if boxes & {(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)}]
            boxes = {(r, c) for r, c in boxes if not any(abs(r - x) <= 1 and abs(c - y) <= 1 for x, y in active)}
            def is_held(r, c):
                return r == m - 1 or (r + 1, c) in bombs or (r + 1, c) in boxes and is_held(r + 1, c)
            boxes = {(r + (not is_held(r, c)), c) for r, c in boxes}
        return [["#" if (r, c) in boxes else "*" if (r, c) in bombs else "-" for c in range(n)] for r in range(m)]
# == minimum-operations-to-make-mountain-array-ii
class Solution:
    def minOperations(self, nums):
        n = len(nums)
        if n < 3:
            return -1
        nums = [x - min(nums) + n + 1 for x in nums]
        high = max(nums) + n
        def rising(items):
            """The cost for each prefix, by the value of its last one."""
            best, costs = [0] * (high + 1), []
            for x in items:
                costs.append([abs(x - value) + before for value, before in enumerate(best)])
                costs[-1][0] = inf
                best = [inf, *accumulate(costs[-1][:-1], min)]
            return costs
        left, right = rising(nums), rising(nums[::-1])[::-1]
        return min(a + b - abs(nums[peak] - value) for peak in range(1, n - 1) for value, (a, b) in enumerate(zip(left[peak], right[peak])) if value)
# -- simple
class Solution:
    def minOperations(self, nums):
        n = len(nums)
        if n < 3:
            return -1
        low, high = min(nums) - n, max(nums) + n
        assert high - low <= 200
        @lru_cache(None)
        def least(i, before, falling):
            if i == n:
                return 0 if falling else inf
            options = [abs(nums[i] - x) + least(i + 1, x, falling) for x in (range(low, before) if falling else range(before + 1, high + 1))]
            if not falling and i > 1:
                options += [abs(nums[i] - x) + least(i + 1, x, True) for x in range(low, before)]
            return min(options, default=inf)
        return least(0, low - 1, False)
# == count-k-products-in-range
class Solution:
    def countKProducts(self, k, l, r):
        # 1 can always be one of them, and two large factors can become one. So k - 1 factors from 2 on are enough
        if k > 10:
            return 0
        found = bytearray(r + 1)
        def go(product, least, left):
            if left == 1:
                first = product * least
                if first <= r:
                    found[first::product] = b"\x01" * len(range(first, r + 1, product))
                return
            factor = least
            while product * math.prod(range(factor, factor + left)) <= r:
                go(product * factor, factor + 1, left - 1)
                factor += 1
        go(1, 2, k - 1)
        return sum(found[l:])
# -- simple
class Solution:
    def countKProducts(self, k, l, r):
        assert r <= 3000
        def can(n, k, least):
            if k == 1:
                return n >= least
            return any(n % d == 0 and can(n // d, k - 1, d + 1) for d in range(least, n + 1) if d * d <= n)
        return sum(can(n, k, 1) for n in range(l, r + 1))
# == minimum-operations-to-achieve-at-least-k-peaks-ii
class Solution:
    def minOperations(self, nums, k):
        n = len(nums)
        if k > n // 2:
            return -1
        if k == 0:
            return 0
        values = sorted({x + more for x in nums for more in (-1, 0, 1)})
        size = len(values)
        costs = [[abs(x - value) for value in values] for x in nums]
        def smallest_after(items):
            """For each place, the smallest item behind it."""
            return [*accumulate(reversed(items[1:]), min)][::-1] + [inf]
        best = inf
        # With two neighbors that are no peaks, the circle can be cut between them
        for start in range(n):
            low = [[inf] * size for _ in range(k + 1)]
            peak = [[inf] * size for _ in range(k + 1)]
            low[0] = costs[start][:]
            for i in range(1, n):
                own = costs[(start + i) % n]
                now_low, now_peak = [], [[inf] * size]
                for j in range(k + 1):
                    free, down = min(low[j]), smallest_after(peak[j])
                    now_low.append([cost + min(free, x) for cost, x in zip(own, down)])
                    if j < k:
                        up = [inf, *accumulate(low[j][:-1], min)]
                        now_peak.append([cost + x for cost, x in zip(own, up)])
                low, peak = now_low, now_peak
            best = min(best, min(low[k]))
        # Otherwise every second one is a peak
        if n == 2 * k:
            for shift in range(2):
                for first, value in enumerate(values):
                    now = [inf] * size
                    now[first] = costs[shift][first]
                    for i in range(1, n):
                        near = [inf, *accumulate(now[:-1], min)] if i % 2 else smallest_after(now)
                        now = [cost + x for cost, x in zip(costs[(shift + i) % n], near)]
                    best = min(best, min(now[first + 1:], default=inf))
        return best
# -- simple
class Solution:
    def minOperations(self, nums, k):
        n = len(nums)
        options = range(min(nums) - 1, max(nums) + 2)
        assert len(options) ** n <= 170000
        best = inf
        for now in itertools.product(options, repeat=n):
            if sum(now[i] > now[i - 1] and now[i] > now[(i + 1) % n] for i in range(n)) >= k:
                best = min(best, sum(abs(a - b) for a, b in zip(now, nums)))
        return -1 if best == inf else best
# == maximum-score-with-switching-and-decay-penalties-ii
class Solution:
    def maxScore(self, events, transitionCost, decay):
        n = len(events)
        sums = [[0, *accumulate(row[s] for row in events)] for s in range(3)]
        ends = [[-inf] * 3 for _ in range(n)]
        enter = [[0] * 3]  # the best score before a stretch that starts at the step
        for i in range(n):
            if i:
                enter.append([max(ends[i - 1][a] - transitionCost[a][s] for a in range(3) if a != s) for s in range(3)])
            for s in range(3):
                own, slow = sums[s], decay[s]
                ends[i][s] = max(enter[j][s] + own[i + 1] - own[j] - slow * (i - j) * (i - j + 1) // 2 for j in range(i + 1))
        return max(ends[-1])
# -- simple
class Solution:
    def maxScore(self, events, transitionCost, decay):
        n = len(events)
        assert n <= 9
        best = -inf
        for states in itertools.product(range(3), repeat=n):
            score, stay = events[0][states[0]], 0
            for i in range(1, n):
                before, now = states[i - 1], states[i]
                stay = stay + 1 if before == now else 0
                score += events[i][now] - (decay[now] * stay if stay else transitionCost[before][now])
            best = max(best, score)
        return best
