# == number-of-effective-subsequences
class Solution:
    def countEffective(self, nums):
        full = reduce(operator.or_, nums)
        size = 1 << full.bit_length()
        inside = [0] * size
        for x in nums:
            inside[x] += 1
        half = 1
        while half < size:
            step = 2 * half
            if half < 1000:
                for i in range(half):
                    inside[half + i::step] = map(operator.add, inside[half + i::step], inside[i::step])
            else:
                for i in range(0, size, step):
                    inside[i + half:i + step] = map(operator.add, inside[i + half:i + step], inside[i:i + half])
            half = step
        mod = 10 ** 9 + 7
        power = [1]
        for _ in nums:
            power.append(power[-1] * 2 % mod)
        same = 0  # how many subsequences have all the bits
        for mask in range(size):
            if mask & full == mask:
                same += -power[inside[mask]] if (mask ^ full).bit_count() % 2 else power[inside[mask]]
        return (power[-1] - same) % mod
# -- simple
class Solution:
    def countEffective(self, nums):
        assert len(nums) <= 14
        full = reduce(operator.or_, nums)
        return sum(reduce(operator.or_, [x for i, x in enumerate(nums) if not mask >> i & 1], 0) < full for mask in range(1 << len(nums)))
# == minimum-operations-to-equalize-subarrays
class Solution:
    def minOperations(self, nums, k, queries):
        changes = [0]
        for a, b in zip(nums, nums[1:]):
            changes.append(changes[-1] + (a % k != b % k))
        answer = []
        for left, right in queries:
            if changes[left] != changes[right]:
                answer.append(-1)
                continue
            part = sorted(nums[left:right + 1])
            half = len(part) // 2
            answer.append((sum(part[-half:]) - sum(part[:half])) // k if half else 0)
        return answer
# -- simple
class Solution:
    def minOperations(self, nums, k, queries):
        answer = []
        for left, right in queries:
            part = nums[left:right + 1]
            costs = [sum(abs(x - goal) // k for x in part) for goal in part if all((x - goal) % k == 0 for x in part)]
            answer.append(min(costs, default=-1))
        return answer
# == minimum-inversion-count-in-subarrays-of-fixed-length
class Solution:
    def minInversionCount(self, nums, k):
        window, count, best = [], 0, inf
        for i, x in enumerate(nums):
            count += len(window) - bisect_right(window, x)
            insort(window, x)
            if i >= k:
                old = nums[i - k]
                at = bisect_left(window, old)
                count -= at
                window.pop(at)
            if i >= k - 1:
                best = min(best, count)
        return best
# -- simple
class Solution:
    def minInversionCount(self, nums, k):
        return min(sum(a > b for a, b in combinations(nums[i:i + k], 2)) for i in range(len(nums) - k + 1))
# == total-score-of-dungeon-runs
class Solution:
    def totalScore(self, hp, damage, requirement):
        before, total = [0], 0
        for hurt, need in zip(damage, requirement):
            total += len(before) - bisect_left(before, before[-1] + hurt + need - hp)
            before.append(before[-1] + hurt)
        return total
# -- simple
class Solution:
    def totalScore(self, hp, damage, requirement):
        total = 0
        for start in range(len(damage)):
            now = hp
            for i in range(start, len(damage)):
                now -= damage[i]
                total += now >= requirement[i]
        return total
# == maximum-subgraph-score-in-a-tree
class Solution:
    def maxSubgraphScore(self, n, edges, good):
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
        best = [1 if x else -1 for x in good]
        for node in reversed(order[1:]):
            best[parent[node]] += max(0, best[node])
        for node in order[1:]:
            best[node] += max(0, best[parent[node]] - max(0, best[node]))
        return best
# -- simple
class Solution:
    def maxSubgraphScore(self, n, edges, good):
        assert n <= 10
        best = [-n] * n
        for mask in range(1, 1 << n):
            inside = [i for i in range(n) if mask >> i & 1]
            # A part of a tree is connected when it has one edge less than nodes
            if sum(mask >> a & mask >> b & 1 for a, b in edges) == len(inside) - 1:
                score = sum(1 if good[i] else -1 for i in inside)
                for i in inside:
                    best[i] = max(best[i], score)
        return best
# == last-remaining-integer-after-alternating-deletion-operations
class Solution:
    def lastInteger(self, n):
        first, step, from_left = 1, 1, True
        while n > 1:
            if not from_left and n % 2 == 0:
                first += step
            n = (n + 1) // 2
            step *= 2
            from_left = not from_left
        return first
# -- simple
class Solution:
    def lastInteger(self, n):
        assert n <= 200000
        numbers, from_left = list(range(1, n + 1)), True
        while len(numbers) > 1:
            numbers = numbers[::2] if from_left else numbers[::-1][::2][::-1]
            from_left = not from_left
        return numbers[0]
# == minimum-swaps-to-avoid-forbidden-values
class Solution:
    def minSwaps(self, nums, forbidden):
        both = Counter(nums) + Counter(forbidden)
        if max(both.values()) > len(nums):
            return -1
        bad = Counter(a for a, b in zip(nums, forbidden) if a == b)
        total = sum(bad.values())
        return max((total + 1) // 2, max(bad.values(), default=0))
# -- simple
class Solution:
    def minSwaps(self, nums, forbidden):
        assert len(nums) <= 7
        now, seen, swaps = {tuple(nums)}, set(), 0
        while now:
            if any(all(a != b for a, b in zip(items, forbidden)) for items in now):
                return swaps
            seen |= now
            later = set()
            for items in now:
                for i, j in combinations(range(len(items)), 2):
                    other = list(items)
                    other[i], other[j] = other[j], other[i]
                    later.add(tuple(other))
            now = later - seen
            swaps += 1
        return -1
# == total-sum-of-interaction-cost-in-tree-groups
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
        total = 0
        for label, size in Counter(group).items():
            below = [int(x == label) for x in group]
            for node in reversed(order[1:]):
                total += below[node] * (size - below[node])
                below[parent[node]] += below[node]
        return total
# -- simple
class Solution:
    def interactionCosts(self, n, edges, group):
        away = [[0 if i == j else inf for j in range(n)] for i in range(n)]
        for a, b in edges:
            away[a][b] = away[b][a] = 1
        for k in range(n):
            for i in range(n):
                for j in range(n):
                    away[i][j] = min(away[i][j], away[i][k] + away[k][j])
        return sum(away[i][j] for i in range(n) for j in range(i) if group[i] == group[j])
# == find-maximum-value-in-a-constrained-sequence
class Solution:
    def findMaxVal(self, n, restrictions, diff):
        most = [inf] * n
        most[0] = 0
        for i, limit in restrictions:
            most[i] = limit
        for i in range(1, n):
            most[i] = min(most[i], most[i - 1] + diff[i - 1])
        for i in range(n - 2, -1, -1):
            most[i] = min(most[i], most[i + 1] + diff[i])
        return max(most)
# -- simple
class Solution:
    def findMaxVal(self, n, restrictions, diff):
        limit = dict(map(tuple, restrictions))
        @lru_cache(None)
        def best(i, value):
            if i == n - 1:
                return value
            return max([value if (rest := best(i + 1, x)) >= 0 and rest < value else rest
                        for x in range(max(0, value - diff[i]), min(value + diff[i], limit.get(i + 1, inf)) + 1)], default=-1)
        return best(0, 0)
# == count-routes-to-climb-a-rectangular-grid
class Solution:
    def numberOfRoutes(self, grid, d):
        mod, m = 10 ** 9 + 7, len(grid[0])
        def spread(ways, reach):
            sums = [0, *accumulate(ways)]
            return [(sums[min(m, c + reach + 1)] - sums[max(0, c - reach)]) % mod for c in range(m)]
        up = [int(cell == ".") for cell in grid[-1]]
        for r in range(len(grid) - 1, -1, -1):
            stay = [(near - own) * (cell == ".") for near, own, cell in zip(spread(up, d), up, grid[r])]
            both = [a + b for a, b in zip(up, stay)]
            if r == 0:
                return sum(both) % mod
            up = [ways * (cell == ".") for ways, cell in zip(spread(both, isqrt(d * d - 1)), grid[r - 1])]
# -- simple
class Solution:
    def numberOfRoutes(self, grid, d):
        m = len(grid[0])
        @lru_cache(None)
        def go(r, c, stayed):
            total = int(r == 0)
            for row in (r, r - 1):
                if row < 0 or row == r and stayed:
                    continue
                for other in range(m):
                    if grid[row][other] == "." and (row, other) != (r, c) and (row - r) ** 2 + (other - c) ** 2 <= d * d:
                        total += go(row, other, row == r)
            return total
        return sum(go(len(grid) - 1, c, False) for c in range(m) if grid[-1][c] == ".") % (10 ** 9 + 7)
# == minimum-partition-score
class Solution:
    def minPartitionScore(self, nums, k):
        sums = [0, *accumulate(nums)]
        n = len(nums)
        best = [0] + [inf] * n
        for parts in range(1, k + 1):
            now, lines = [inf] * (n + 1), deque()  # lines as (slope, start)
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
# == count-non-decreasing-arrays-with-given-digit-sums
class Solution:
    def countArrays(self, digitSum):
        mod = 10 ** 9 + 7
        numbers = defaultdict(list)
        for x in range(5001):
            numbers[sum(map(int, str(x)))].append(x)
        before, ways = [0], [1]
        for wanted in digitSum:
            now = numbers.get(wanted, [])
            sums = [0, *accumulate(ways)]
            ways = [sums[bisect_right(before, x)] % mod for x in now]
            before = now
        return sum(ways) % mod
# -- simple
class Solution:
    def countArrays(self, digitSum):
        ways = [1] + [0] * 5000
        for wanted in digitSum:
            total, now = 0, []
            for x in range(5001):
                total += ways[x]
                now.append(total if x // 1000 + x // 100 % 10 + x // 10 % 10 + x % 10 == wanted else 0)
            ways = now
        return sum(ways) % (10 ** 9 + 7)
# == incremental-even-weighted-cycle-queries
class Solution:
    def numberOfEdgesAdded(self, n, edges):
        parent, side = list(range(n)), [0] * n
        def find(x):
            total, path = 0, []
            while parent[x] != x:
                path.append(x)
                x = parent[x]
            for node in reversed(path):
                total ^= side[node]
                parent[node], side[node] = x, total
            return x
        added = 0
        for a, b, weight in edges:
            x, y = find(a), find(b)
            if x != y:
                parent[x] = y
                side[x] = side[a] ^ side[b] ^ weight
                added += 1
            else:
                added += side[a] ^ side[b] == weight
        return added
# -- simple
class Solution:
    def numberOfEdgesAdded(self, n, edges):
        assert n <= 10
        fits = list(itertools.product((0, 1), repeat=n))
        added = 0
        for a, b, weight in edges:
            left = [sides for sides in fits if sides[a] ^ sides[b] == weight]
            if left:
                fits, added = left, added + 1
        return added
# == minimum-operations-to-achieve-at-least-k-peaks
class Solution:
    def minOperations(self, nums, k):
        n = len(nums)
        if k > n // 2:
            return -1
        cost = [max(0, max(nums[i - 1], nums[(i + 1) % n]) + 1 - nums[i]) for i in range(n)]
        def fewest(items):
            free, taken = [0] + [inf] * k, [inf] * (k + 1)
            for x in items:
                free, taken = [min(a, b) for a, b in zip(free, taken)], [inf] + [a + x for a in free[:k]]
            return min(free[k], taken[k])
        return min(fewest(cost[1:]), fewest(cost[:-1]))
# -- simple
class Solution:
    def minOperations(self, nums, k):
        n = len(nums)
        high = max(nums) - min(nums) + 2
        assert high ** n <= 100000
        best = inf
        for more in itertools.product(range(high), repeat=n):
            now = [x + y for x, y in zip(nums, more)]
            if sum(now[i] > now[i - 1] and now[i] > now[(i + 1) % n] for i in range(n)) >= k:
                best = min(best, sum(more))
        return -1 if best == inf else best
# == k-th-smallest-remaining-even-integer-in-subarray-queries
class Solution:
    def kthRemainingInteger(self, nums, queries):
        evens = [i for i, x in enumerate(nums) if x % 2 == 0]
        answer = []
        for left, right, k in queries:
            start, end = bisect_left(evens, left), bisect_right(evens, right)
            low, high = start, end
            while low < high:
                middle = (low + high) // 2
                if nums[evens[middle]] // 2 - 1 - (middle - start) < k:
                    low = middle + 1
                else:
                    high = middle
            answer.append(2 * (k + low - start))
        return answer
# -- simple
class Solution:
    def kthRemainingInteger(self, nums, queries):
        answer = []
        for left, right, k in queries:
            assert k <= 100000
            gone, x = set(nums[left:right + 1]), 0
            while k:
                x += 2
                k -= x not in gone
            answer.append(x)
        return answer
# == maximize-fixed-points-after-deletions
class Solution:
    def maxFixedPoints(self, nums):
        last = []
        for _, x in sorted((i - x, x) for i, x in enumerate(nums) if x <= i):
            at = bisect_left(last, x)
            last[at:at + 1] = [x]
        return len(last)
# -- simple
class Solution:
    def maxFixedPoints(self, nums):
        assert len(nums) <= 14
        return max(sum(i == x for i, x in enumerate(kept)) for size in range(len(nums) + 1) for kept in combinations(nums, size))
# == minimum-flips-to-make-binary-string-coherent
class Solution:
    def minFlips(self, s):
        ones = s.count("1")
        best = min(len(s) - ones, max(0, ones - 1))
        if len(s) > 1:
            ends = (s[0] + s[-1]).count("1")
            best = min(best, 2 - ends + ones - ends)
        return best
# -- simple
class Solution:
    def minFlips(self, s):
        assert len(s) <= 12
        def fits(text):
            return not any("".join(part) in ("011", "110") for part in combinations(text, 3))
        return min(sum(a != b for a, b in zip(s, text)) for text in itertools.product("01", repeat=len(s)) if fits(text))
# == minimum-generations-to-target-point
class Solution:
    def minGenerations(self, points, target):
        known, new, target = set(), set(map(tuple, points)), tuple(target)
        generation = 0
        while new:
            if target in new:
                return generation
            old = known | new
            new = {((a + x) // 2, (b + y) // 2, (c + z) // 2) for a, b, c in new for x, y, z in old} - old
            known = old
            generation += 1
        return -1
# -- simple
class Solution:
    def minGenerations(self, points, target):
        level = {tuple(p): 0 for p in points}
        changed = True
        while changed:
            changed = False
            for a, b in combinations(list(level), 2):
                middle = tuple((x + y) // 2 for x, y in zip(a, b))
                if level.get(middle, inf) > max(level[a], level[b]) + 1:
                    level[middle] = max(level[a], level[b]) + 1
                    changed = True
        return level.get(tuple(target), -1)
# == minimum-threshold-path-with-limited-heavy-edges
class Solution:
    def minimumThreshold(self, n, edges, source, target, k):
        near = [[] for _ in range(n)]
        for a, b, weight in edges:
            near[a].append((b, weight))
            near[b].append((a, weight))
        def can(threshold):
            heavy = [inf] * n
            heavy[source] = 0
            queue = deque([source])
            while queue:
                a = queue.popleft()
                for b, weight in near[a]:
                    more = weight > threshold
                    if heavy[a] + more < heavy[b]:
                        heavy[b] = heavy[a] + more
                        queue.append(b) if more else queue.appendleft(b)
            return heavy[target] <= k
        options = [0] + sorted({edge[2] for edge in edges})
        if not can(options[-1]):
            return -1
        low, high = 0, len(options) - 1
        while low < high:
            middle = (low + high) // 2
            if can(options[middle]):
                high = middle
            else:
                low = middle + 1
        return options[low]
# -- simple
class Solution:
    def minimumThreshold(self, n, edges, source, target, k):
        assert n <= 8
        best = inf
        def walk(node, seen, weights):
            nonlocal best
            if node == target:
                rest = sorted(weights, reverse=True)[k:]
                best = min(best, rest[0] if rest else 0)
                return
            for a, b, weight in edges:
                for x, y in ((a, b), (b, a)):
                    if x == node and y not in seen:
                        walk(y, seen | {y}, weights + [weight])
        walk(source, {source}, [])
        return -1 if best == inf else best
# == minimize-array-sum-using-divisible-replacements
class Solution:
    def minArraySum(self, nums):
        least = {}
        there = set(nums)
        high = max(nums)
        for x in sorted(there):
            if x not in least:
                for y in range(x, high + 1, x):
                    if y in there:
                        least.setdefault(y, x)
        return sum(least[x] for x in nums)
# -- simple
class Solution:
    def minArraySum(self, nums):
        return sum(min(x for x in nums if y % x == 0) for y in nums)
# == minimum-cost-to-buy-apples-ii
class Solution:
    def minCost(self, n, prices, roads):
        near = [[] for _ in range(n)]
        for a, b, cost, tax in roads:
            near[a].append((b, cost, cost * tax))
            near[b].append((a, cost, cost * tax))
        def costs(start, kind):
            best, heap = {}, [(0, start)]
            while heap:
                spent, node = heappop(heap)
                if node not in best:
                    best[node] = spent
                    for road in near[node]:
                        if road[0] not in best:
                            heappush(heap, (spent + road[kind], road[0]))
            return best
        answer = []
        for i in range(n):
            empty, full = costs(i, 1), costs(i, 2)
            answer.append(min(empty[j] + full[j] + prices[j] for j in empty))
        return answer
# -- simple
class Solution:
    def minCost(self, n, prices, roads):
        tables = []
        for kind in range(2):
            away = [[0 if i == j else inf for j in range(n)] for i in range(n)]
            for a, b, cost, tax in roads:
                away[a][b] = away[b][a] = min(away[a][b], cost * (tax if kind else 1))
            for k in range(n):
                for i in range(n):
                    for j in range(n):
                        away[i][j] = min(away[i][j], away[i][k] + away[k][j])
            tables.append(away)
        return [min(tables[0][i][j] + prices[j] + tables[1][j][i] for j in range(n)) for i in range(n)]
# == largest-local-values-in-a-matrix-ii
class Solution:
    def countLocalMaximums(self, matrix):
        n, m, total = len(matrix), len(matrix[0]), 0
        # A place is no maximum when a larger value is near it, so the values are added from large to small
        greater = [[0] * (m + 1) for _ in range(n)]
        cells = defaultdict(list)
        for i in range(n):
            for j in range(m):
                cells[matrix[i][j]].append((i, j))
        for x in sorted(cells, reverse=True):
            if x == 0:
                break
            for i, j in cells[x]:
                found = False
                for row in range(max(0, i - x), min(n, i + x + 1)):
                    reach = x - 1 if abs(row - i) == x else x
                    if greater[row][min(m, j + reach + 1)] > greater[row][max(0, j - reach)]:
                        found = True
                        break
                total += not found
            for i in {i for i, _ in cells[x]}:
                greater[i] = [0, *accumulate(int(value >= x) for value in matrix[i])]
        return total
# -- simple
class Solution:
    def countLocalMaximums(self, matrix):
        n, m, total = len(matrix), len(matrix[0]), 0
        for i in range(n):
            for j in range(m):
                x = matrix[i][j]
                total += x > 0 and all(matrix[a][b] <= x for a in range(n) for b in range(m) if abs(a - i) <= x and abs(b - j) <= x and not abs(a - i) == abs(b - j) == x)
        return int(total)
# == maximum-path-intersection-sum-in-a-grid
class Solution:
    def maxScore(self, grid):
        # The shared cells are always a part of one row or column. A single one can't be at the border
        best = max([x for row in grid[1:-1] for x in row[1:-1]], default=-inf)
        for line in [*grid, *zip(*grid)]:
            one = more = -inf
            for x in line:
                more = max(more, one) + x
                one = x
                best = max(best, more)
        return best
# -- simple
class Solution:
    def maxScore(self, grid):
        m, n = len(grid), len(grid[0])
        assert comb(m + n - 2, m - 1) <= 130
        def paths(r, c, step, end):
            if (r, c) == (end, n - 1):
                return [{(r, c)}]
            found = []
            if c + 1 < n:
                found += paths(r, c + 1, step, end)
            if r != end:
                found += paths(r + step, c, step, end)
            return [path | {(r, c)} for path in found]
        return max(sum(grid[r][c] for r, c in a & b) for a in paths(0, 0, 1, m - 1) for b in paths(m - 1, 0, -1, 0))
# == count-non-adjacent-subsets-in-a-rooted-tree
class Solution:
    def countValidSubsets(self, parent, nums, k):
        mod, n = 10 ** 9 + 7, len(nums)
        def join(a, b):
            result = [0] * k
            for i, x in enumerate(a):
                if x:
                    for j, y in enumerate(b):
                        if y:
                            result[(i + j) % k] += x * y
            return [x % mod for x in result]
        out = [[1] + [0] * (k - 1) for _ in range(n)]
        taken = [[int(i == x % k) for i in range(k)] for x in nums]
        for node in range(n - 1, 0, -1):
            above = parent[node]
            out[above] = join(out[above], [a + b for a, b in zip(out[node], taken[node])])
            taken[above] = join(taken[above], out[node])
        return (out[0][0] + taken[0][0] - 1) % mod
# -- simple
class Solution:
    def countValidSubsets(self, parent, nums, k):
        n = len(nums)
        assert n <= 13
        return sum(all(not (mask >> i & 1 and mask >> parent[i] & 1) for i in range(1, n)) and sum(nums[i] for i in range(n) if mask >> i & 1) % k == 0 for mask in range(1, 1 << n))
# == number-of-pairs-after-increment
class Solution:
    def numberOfPairs(self, nums1, nums2, queries):
        count, answer = Counter(nums2), []
        for kind, *rest in queries:
            if kind == 2:
                answer.append(sum(count[rest[0] - x] for x in nums1))
            else:
                for i in range(rest[0], rest[1] + 1):
                    count[nums2[i]] -= 1
                    nums2[i] += rest[2]
                    count[nums2[i]] += 1
        return answer
# -- simple
class Solution:
    def numberOfPairs(self, nums1, nums2, queries):
        answer = []
        for query in queries:
            if query[0] == 2:
                answer.append(sum(a + b == query[1] for a in nums1 for b in nums2))
            else:
                nums2 = [x + query[3] if query[1] <= i <= query[2] else x for i, x in enumerate(nums2)]
        return answer
# == lexicographically-maximum-mex-array
class Solution:
    def maximumMEX(self, nums):
        n = len(nums)
        after, seen, mex = [0] * n, set(), 0
        for i in range(n - 1, -1, -1):
            seen.add(nums[i])
            while mex in seen:
                mex += 1
            after[i] = mex
        result, i = [], 0
        while i < n:
            wanted, found, start = after[i], set(), i
            while i == start or len(found) < wanted:
                if nums[i] < wanted:
                    found.add(nums[i])
                i += 1
            result.append(wanted)
        return result
# -- simple
class Solution:
    def maximumMEX(self, nums):
        assert len(nums) <= 14
        def mex(items):
            return next(x for x in range(len(items) + 1) if x not in items)
        def best(items):
            return max([[mex(items[:k])] + best(items[k:]) for k in range(1, len(items) + 1)], default=[])
        return best(nums)
# == maximum-total-value-of-covered-indices
class Solution:
    def maxTotal(self, nums, s):
        free, covered = 0, -inf  # the best total by whether the last place has a token
        for i, token in enumerate(s):
            if token == "0":
                free, covered = max(free, covered), -inf
            else:
                moved = max(free + nums[i - 1], covered) if i else -inf
                free, covered = moved, max(free, covered) + nums[i]
        return max(free, covered)
# -- simple
class Solution:
    def maxTotal(self, nums, s):
        tokens = [i for i, x in enumerate(s) if x == "1"]
        assert len(tokens) <= 14
        return max(sum(nums[i] for i in {i - step for i, step in zip(tokens, steps)}) for steps in itertools.product(*[(0, 1) if i else (0,) for i in tokens]))
# == maximum-score-with-co-prime-element
class Solution:
    def maxScore(self, nums, maxVal):
        high = max(maxVal, *nums)
        count = [0] * (high + 1)
        for x in nums:
            count[x] += 1
        mobius = [0, 1] + [0] * (high - 1)
        coprime = [0] * (high + 1)
        for d in range(1, high + 1):
            if mobius[d]:
                for i in range(2 * d, high + 1, d):
                    mobius[i] -= mobius[d]
                multiples = sum(count[d::d]) * mobius[d]
                if multiples:
                    for i in range(d, high + 1, d):
                        coprime[i] += multiples
        best = -inf
        for x in range(1, high + 1):
            others = len(nums) - coprime[x]
            if count[x]:
                best = max(best, x - (others - 1 if x > 1 else 0))
            if x <= maxVal:
                best = max(best, x - max(1, others))
        return best
# -- simple
class Solution:
    def maxScore(self, nums, maxVal):
        assert (maxVal + 1) ** len(nums) <= 100000
        best = -inf
        for now in itertools.product(*[{x, *range(1, maxVal + 1)} for x in nums]):
            changes = sum(a != b for a, b in zip(now, nums))
            for i, x in enumerate(now):
                if x - changes > best and all(gcd(x, y) == 1 for j, y in enumerate(now) if j != i):
                    best = x - changes
        return best
# == maximum-sum-of-m-non-overlapping-subarrays-i
class Solution:
    def maximumSum(self, nums, m, l, r):
        n = len(nums)
        sums = [0, *accumulate(nums)]
        before, best = [0] * (n + 1), -inf
        for _ in range(min(m, n // l)):
            now, starts = [-inf] * (n + 1), deque()
            for i in range(l, n + 1):
                start = i - l
                value = before[start] - sums[start]
                while starts and starts[-1][1] <= value:
                    starts.pop()
                starts.append((start, value))
                if starts[0][0] < i - r:
                    starts.popleft()
                now[i] = max(now[i - 1], starts[0][1] + sums[i])
            before, best = now, max(best, now[n])
        return best
# -- simple
class Solution:
    def maximumSum(self, nums, m, l, r):
        n = len(nums)
        assert n <= 12
        def most(start, left):
            best = -inf
            for i in range(start, n):
                for j in range(i + l, min(n, i + r) + 1):
                    best = max(best, sum(nums[i:j]) + (max(0, most(j, left - 1)) if left > 1 else 0))
            return best
        return most(0, m)
# == maximum-sum-of-m-non-overlapping-subarrays-ii
class Solution:
    def maximumSum(self, nums, m, l, r):
        n = len(nums)
        sums = [0, *accumulate(nums)]
        before, best = [0] * (n + 1), -inf
        for _ in range(min(m, n // l)):
            now, starts = [-inf] * (n + 1), deque()
            for i in range(l, n + 1):
                start = i - l
                value = before[start] - sums[start]
                while starts and starts[-1][1] <= value:
                    starts.pop()
                starts.append((start, value))
                if starts[0][0] < i - r:
                    starts.popleft()
                now[i] = max(now[i - 1], starts[0][1] + sums[i])
            if now[n] <= best:
                break
            before, best = now, now[n]
        return best
# -- simple
class Solution:
    def maximumSum(self, nums, m, l, r):
        n = len(nums)
        assert n <= 12
        def most(start, left):
            best = -inf
            for i in range(start, n):
                for j in range(i + l, min(n, i + r) + 1):
                    best = max(best, sum(nums[i:j]) + (max(0, most(j, left - 1)) if left > 1 else 0))
            return best
        return most(0, m)
# == count-good-integers-in-a-range
class Solution:
    def goodIntegers(self, l, r, k):
        @lru_cache(None)
        def free(last, left):
            return 1 if left == 0 else sum(free(d, left - 1) for d in range(10) if abs(d - last) <= k)
        def up_to(n):
            """The good numbers from 1 to n."""
            digits = list(map(int, str(n)))
            total = sum(free(d, size - 1) for size in range(1, len(digits)) for d in range(1, 10))
            last = None
            for i, digit in enumerate(digits):
                for d in range(i == 0, digit):
                    if last is None or abs(d - last) <= k:
                        total += free(d, len(digits) - i - 1)
                if last is not None and abs(digit - last) > k:
                    return total
                last = digit
            return total + 1
        return up_to(r) - up_to(l - 1)
# -- simple
class Solution:
    def goodIntegers(self, l, r, k):
        assert r - l <= 100000
        return sum(all(abs(int(a) - int(b)) <= k for a, b in zip(str(x), str(x)[1:])) for x in range(l, r + 1))
# == maximum-total-value
class Solution:
    def maxTotalValue(self, value, decay, m):
        def count(least):
            return sum((v - least) // d + 1 for v, d in zip(value, decay) if v >= least)
        low, high = 1, max(value) + 1  # the smallest gain that is not reached m times
        while low < high:
            middle = (low + high) // 2
            if count(middle) > m:
                low = middle + 1
            else:
                high = middle
        total, left = 0, m
        for v, d in zip(value, decay):
            if v >= low:
                times = (v - low) // d + 1
                left -= times
                total += times * v - d * times * (times - 1) // 2
        return (total + left * (low - 1)) % (10 ** 9 + 7)
# -- simple
class Solution:
    def maxTotalValue(self, value, decay, m):
        assert m <= 50000
        now, total = list(value), 0
        for _ in range(m):
            i = now.index(max(now))
            if now[i] <= 0:
                break
            total += now[i]
            now[i] -= decay[i]
        return total % (10 ** 9 + 7)
# == minimum-operations-to-transform-binary-string
class Solution:
    def minOperations(self, s1, s2):
        if len(s1) == 1:
            return -1 if s1 > s2 else int(s1 < s2)
        total = 0
        for (a, b), run in itertools.groupby(zip(s1, s2)):
            size = len(list(run))
            if a < b:
                total += size
            elif a > b:
                total += size // 2 + size % 2 * 2
        return total
# -- simple
class Solution:
    def minOperations(self, s1, s2):
        assert len(s1) <= 12
        now, seen, steps = {s1}, set(), 0
        while now:
            if s2 in now:
                return steps
            seen |= now
            later = set()
            for s in now:
                for i in range(len(s)):
                    if s[i] == "0":
                        later.add(s[:i] + "1" + s[i + 1:])
                    if s[i:i + 2] == "11":
                        later.add(s[:i] + "00" + s[i + 2:])
            now = later - seen
            steps += 1
        return -1
# == count-distinct-ways-to-form-target-from-two-strings
class Solution:
    def interleaveCharacters(self, word1, word2, target):
        mod, n, m = 10 ** 9 + 7, len(word1), len(word2)
        ways = [[0] * (m + 1) for _ in range(n + 1)]  # by the last place used in both words, 0 for none
        ways[0][0] = 1
        for letter in target:
            now = [[0] * (m + 1) for _ in range(n + 1)]
            sums = [0] * (m + 1)
            for i in range(n + 1):
                if i and word1[i - 1] == letter:
                    now[i] = [x % mod for x in sums]
                sums = [a + b for a, b in zip(sums, ways[i])]
                total = 0
                for j in range(m + 1):
                    if j and word2[j - 1] == letter:
                        now[i][j] += total
                    total += ways[i][j]
            ways = now
        return sum(map(sum, (row[1:] for row in ways[1:]))) % mod
# -- simple
class Solution:
    def interleaveCharacters(self, word1, word2, target):
        def go(t, i, j):
            if t == len(target):
                return int(i > 0 and j > 0)
            return sum(go(t + 1, a + 1, j) for a in range(i, len(word1)) if word1[a] == target[t]) + sum(go(t + 1, i, b + 1) for b in range(j, len(word2)) if word2[b] == target[t])
        return go(0, 0, 0) % (10 ** 9 + 7)
# == divisible-game
class Solution:
    def divisibleGame(self, nums):
        factors = {2}
        for x in nums:
            d = 2
            while d * d <= x:
                while x % d == 0:
                    factors.add(d)
                    x //= d
                d += 1
            if x > 1:
                factors.add(x)
        best = (-inf, 0)
        for k in factors:
            now = most = -inf
            for x in nums:
                now = max(now, 0) + (-x if x % k else x)
                most = max(most, now)
            best = max(best, (most, -k))
        return best[0] * -best[1] % (10 ** 9 + 7)
# -- simple
class Solution:
    def divisibleGame(self, nums):
        assert max(nums) * len(nums) ** 2 <= 100000
        best, chosen = -inf, 0
        for k in range(2, max(nums) + 2):
            for l in range(len(nums)):
                for r in range(l, len(nums)):
                    score = sum(-x if x % k else x for x in nums[l:r + 1])
                    if score > best:
                        best, chosen = score, k
        return best * chosen % (10 ** 9 + 7)
# == palindromic-subarray-sum
class Solution:
    def getSum(self, nums):
        n, sums, best = len(nums), [0, *accumulate(nums)], 0
        items = [0] * (2 * n + 1)
        items[1::2] = nums
        reach, center, right = [0] * len(items), 0, 0
        for i in range(len(items)):
            size = min(reach[2 * center - i], right - i) if i < right else 0
            while i - size - 1 >= 0 and i + size + 1 < len(items) and items[i - size - 1] == items[i + size + 1]:
                size += 1
            reach[i] = size
            if i + size > right:
                center, right = i, i + size
            best = max(best, sums[(i + size) // 2] - sums[(i - size + 1) // 2])
        return best
# -- simple
class Solution:
    def getSum(self, nums):
        parts = [nums[i:j] for i in range(len(nums)) for j in range(i + 1, len(nums) + 1)]
        return max(sum(part) for part in parts if part == part[::-1])
# == create-grid-with-exactly-k-paths-i
class Solution:
    def createGrid(self, m, n, k):
        shapes = {1: [["."]], 2: [["..", ".."]], 3: [["...", "..."], ["..", "..", ".."]], 4: [["....", "...."], ["..", "..", "..", ".."], ["..#", "...", "#.."]]}
        for shape in shapes[k]:
            if len(shape) <= m and len(shape[0]) <= n:
                grid = [["#"] * n for _ in range(m)]
                for r, row in enumerate(shape):
                    grid[r][:len(row)] = row
                r, c = len(shape) - 1, len(shape[0]) - 1
                for row in range(r, m):
                    grid[row][c] = "."
                for column in range(c, n):
                    grid[-1][column] = "."
                return ["".join(row) for row in grid]
        return []
# -- simple
class Solution:
    def createGrid(self, m, n, k):
        assert m * n <= 12
        for cells in itertools.product(".#", repeat=m * n):
            grid = ["".join(cells[i * n:i * n + n]) for i in range(m)]
            def paths(r, c):
                if r == m or c == n or grid[r][c] == "#":
                    return 0
                return 1 if (r, c) == (m - 1, n - 1) else paths(r + 1, c) + paths(r, c + 1)
            if paths(0, 0) == k:
                return grid
        return []
# == maximum-consistent-columns-in-a-grid
class Solution:
    def maxConsistentColumns(self, grid, limit):
        columns = list(zip(*grid))
        longest = []
        for i, column in enumerate(columns):
            best = 0
            for size, other in zip(longest, columns):
                if size > best and all(-limit <= a - b <= limit for a, b in zip(column, other)):
                    best = size
            longest.append(best + 1)
        return max(longest)
# -- simple
class Solution:
    def maxConsistentColumns(self, grid, limit):
        n = len(grid[0])
        assert n <= 12
        for size in range(n, 0, -1):
            for kept in combinations(range(n), size):
                if all(abs(row[b] - row[a]) <= limit for row in grid for a, b in zip(kept, kept[1:])):
                    return size
# == minimum-adjacent-swaps-to-partition-array
class Solution:
    def minAdjacentSwaps(self, nums, a, b):
        middle = large = total = 0
        for x in nums:
            if x < a:
                total += middle + large
            elif x <= b:
                total += large
                middle += 1
            else:
                large += 1
        return total % (10 ** 9 + 7)
# -- simple
class Solution:
    def minAdjacentSwaps(self, nums, a, b):
        parts, swaps = [0 if x < a else 1 if x <= b else 2 for x in nums], 0
        while parts != sorted(parts):
            for i in range(len(parts) - 1):
                if parts[i] > parts[i + 1]:
                    parts[i], parts[i + 1] = parts[i + 1], parts[i]
                    swaps += 1
        return swaps % (10 ** 9 + 7)
# == minimum-cost-to-convert-string-iii
class Solution:
    def minCost(self, source, target, rules, costs):
        n = len(source)
        best = [0] + [inf] * n
        for i in range(n):
            if best[i] == inf:
                continue
            if source[i] == target[i]:
                best[i + 1] = min(best[i + 1], best[i])
            for (pattern, text), cost in zip(rules, costs):
                size = len(text)
                if target.startswith(text, i) and all(p in ("*", c) for p, c in zip(pattern, source[i:i + size])):
                    best[i + size] = min(best[i + size], best[i] + cost + pattern.count("*"))
        return -1 if best[n] == inf else best[n]
# -- simple
class Solution:
    def minCost(self, source, target, rules, costs):
        n, best = len(source), inf
        def go(now, used, spent):
            nonlocal best
            if now == target:
                best = min(best, spent)
            for (pattern, text), cost in zip(rules, costs):
                for l in range(n - len(text) + 1):
                    places = range(l, l + len(text))
                    if not used & set(places) and all(p == "*" or p == now[i] for p, i in zip(pattern, places)):
                        # The order makes no difference, so it always goes to the right
                        if not used or l > max(used):
                            go(now[:l] + text + now[l + len(text):], used | set(places), spent + cost + pattern.count("*"))
        go(source, set(), 0)
        return -1 if best == inf else best
# == transform-binary-string-using-subsequence-sort
class Solution:
    def transformStr(self, s, strs):
        before = [0, *accumulate(map(int, s))]
        answer = []
        for text in strs:
            left = before[-1] - text.count("1")
            holes = text.count("?")
            if not 0 <= left <= holes:
                answer.append(False)
                continue
            zeros, ones, fits = holes - left, 0, True
            for i, letter in enumerate(text, 1):
                if letter == "?":
                    zeros -= 1
                    letter = "0" if zeros >= 0 else "1"
                ones += letter == "1"
                if ones > before[i]:
                    fits = False
                    break
            answer.append(fits)
        return answer
# -- simple
class Solution:
    def transformStr(self, s, strs):
        assert len(s) <= 10
        found, todo = {s}, [s]
        for text in todo:
            for i, j in combinations(range(len(s)), 2):  # sorting is the same as swapping pairs
                if text[i] == "1" and text[j] == "0":
                    other = text[:i] + "0" + text[i + 1:j] + "1" + text[j + 1:]
                    if other not in found:
                        found.add(other)
                        todo.append(other)
        return [any(all(a in ("?", b) for a, b in zip(text, other)) for other in found) for text in strs]
# == minimum-number-of-string-groups-through-transformations
class Solution:
    def minimumGroups(self, words):
        def least(text):
            """The smallest rotation."""
            n = len(text)
            i, j, size = 0, 1, 0
            while i < n and j < n and size < n:
                a, b = text[(i + size) % n], text[(j + size) % n]
                if a == b:
                    size += 1
                    continue
                if a > b:
                    i += size + 1
                else:
                    j += size + 1
                j += i == j
                size = 0
            start = min(i, j)
            return text[start:] + text[:start]
        return len({(least(word[::2]), least(word[1::2])) for word in words})
# -- simple
class Solution:
    def minimumGroups(self, words):
        def same(a, b):
            return len(a) == len(b) and a[::2] in b[::2] * 2 and a[1::2] in b[1::2] * 2
        found = []
        for word in words:
            if not any(same(word, other) for other in found):
                found.append(word)
        return len(found)
# == minimum-possible-maximum-waiting-time
class Solution:
    def minMaxWaitingTime(self, demand, fuel):
        states = {(fuel[0], 0, 0): 0}  # the fuel in the first one, and how long both are still busy
        used = 0
        for need in demand:
            later = {}
            for (first, a, b), worst in states.items():
                second = fuel[1] - used + fuel[0] - first
                if first >= need:
                    state = (first - need, need, max(0, b - a))
                    later[state] = min(later.get(state, inf), max(worst, a))
                if second >= need:
                    state = (first, max(0, a - b), need)
                    later[state] = min(later.get(state, inf), max(worst, b))
            if not later:
                break
            states, used = later, used + need
        return min(states.values()) if used else -1
# -- simple
class Solution:
    def minMaxWaitingTime(self, demand, fuel):
        assert len(demand) <= 14
        def go(i, now, fuel, free, worst):
            options = []
            for j in range(2):
                if i < len(demand) and fuel[j] >= demand[i]:
                    start = max(now, free[j])
                    left, busy = list(fuel), list(free)
                    left[j] -= demand[i]
                    busy[j] = start + demand[i]
                    options.append(go(i + 1, start, left, busy, max(worst, start - now)))
            return max(options, default=(i, -worst))
        served, worst = go(0, 0, fuel, [0, 0], 0)
        return -worst if served else -1
# == peaks-in-array-ii
class Solution:
    def countOfPeaks(self, nums, queries):
        n = len(nums)
        is_peak = lambda i: 0 < i < n - 1 and nums[i - 1] < nums[i] > nums[i + 1]
        peaks = [i for i in range(n) if is_peak(i)]
        answer = []
        for kind, a, b in queries:
            if kind == 1:
                inside = peaks[bisect_right(peaks, a):bisect_left(peaks, b)]
                answer.append(sum((p - a) * (following - p) for p, following in zip(inside, inside[1:] + [b])))
            else:
                nums[a] = b
                for i in range(a - 1, a + 2):
                    at = bisect_left(peaks, i)
                    there = at < len(peaks) and peaks[at] == i
                    if there != is_peak(i):
                        peaks[at:at + there] = [] if there else [i]
        return answer
# -- simple
class Solution:
    def countOfPeaks(self, nums, queries):
        answer = []
        for kind, a, b in queries:
            if kind == 2:
                nums[a] = b
                continue
            parts = [nums[i:j + 1] for i in range(a, b + 1) for j in range(i + 2, b + 1)]
            answer.append(sum(any(x < y > z for x, y, z in zip(part, part[1:], part[2:])) for part in parts))
        return answer
# == elevator-requests-ii
class Solution:
    def elevatorRequests(self, n, start, requests):
        places = sorted({start, *requests})
        size, at = len(places), places.index(start)
        best = {(at, at): (0, 0)}  # the penalty after a stretch is done, standing at its left or right end
        for length in range(1, size):
            waiting = size - length
            later = {}
            for (i, j), (left, right) in best.items():
                if i:
                    cost = min(left + (places[i] - places[i - 1]) * waiting, right + (places[j] - places[i - 1]) * waiting)
                    old = later.get((i - 1, j), (inf, inf))
                    later[i - 1, j] = (min(old[0], cost), old[1])
                if j + 1 < size:
                    cost = min(left + (places[j + 1] - places[i]) * waiting, right + (places[j + 1] - places[j]) * waiting)
                    old = later.get((i, j + 1), (inf, inf))
                    later[i, j + 1] = (old[0], min(old[1], cost))
            best = later
        return min(best[0, size - 1])
# -- simple
class Solution:
    def elevatorRequests(self, n, start, requests):
        assert len(requests) <= 7
        best = inf
        for order in permutations(requests):
            time = total = 0
            for a, b in zip((start, *order), order):
                time += abs(a - b)
                total += time
            best = min(best, total)
        return best
# == valid-k-unique-subarrays-i
class Solution:
    def validSubarrays(self, nums, k, queries):
        rng = random.Random(5)
        code = {x: rng.getrandbits(62) for x in set(nums)}
        odd = [0]
        for x in nums:
            odd.append(odd[-1] ^ code[x])
        return [odd[l] == odd[r + 1] and len(set(nums[l:r + 1])) == k for l, r in queries]
# -- simple
class Solution:
    def validSubarrays(self, nums, k, queries):
        answer = []
        for l, r in queries:
            part = nums[l:r + 1]
            answer.append(len(set(part)) == k and all(part.count(x) % 2 == 0 for x in part))
        return answer
# == count-robot-groups
class Solution:
    def countGroups(self, position, speed, distance):
        import fractions
        groups = 0
        path = []  # who leads the group on the right, as (leader, until when), the first one last
        for i in range(len(position) - 1, -1, -1):
            start, joins = fractions.Fraction(0), None
            while path:
                leader, end = path[-1]
                gap = position[leader] - position[i] - distance
                faster = speed[i] - speed[leader]
                if gap - faster * start <= 0:
                    joins = start
                elif faster > 0:
                    joins = fractions.Fraction(gap, faster)
                if joins is not None and joins <= end:
                    break
                joins = None
                start = end
                path.pop()
            if joins is None:
                groups += 1
                joins = inf
            path.append((i, joins))
        return groups
# -- simple
class Solution:
    def countGroups(self, position, speed, distance):
        import fractions
        groups = [(fractions.Fraction(p), v) for p, v in zip(position, speed)]
        while True:
            groups = [group for i, group in enumerate(groups) if i + 1 == len(groups) or groups[i + 1][0] - group[0] > distance]
            times = [(q - p - distance) / (v - w) for (p, v), (q, w) in zip(groups, groups[1:]) if v > w]
            if not times:
                return len(groups)
            groups = [(p + v * min(times), v) for p, v in groups]
# == minimum-cost-path-with-at-most-k-turns
class Solution:
    def minCost(self, grid, k):
        m, n = len(grid), len(grid[0])
        heap = [(grid[0][0], 0, 0, 0, d) for d in range(2)]
        done = set()
        while heap:
            cost, turns, r, c, d = heappop(heap)
            if (r, c) == (m - 1, n - 1):
                return cost
            if (turns, r, c, d) in done:
                continue
            done.add((turns, r, c, d))
            for other, (dr, dc) in enumerate(((0, 1), (1, 0), (0, -1), (-1, 0))):
                now = turns + (other != d)
                if now <= k and 0 <= r + dr < m and 0 <= c + dc < n:
                    heappush(heap, (cost + grid[r + dr][c + dc], now, r + dr, c + dc, other))
        return -1
# -- simple
class Solution:
    def minCost(self, grid, k):
        m, n = len(grid), len(grid[0])
        @lru_cache(None)
        def rest(r, c, parts, last):
            """The cheapest way to the end with at most this many straight parts."""
            if (r, c) == (m - 1, n - 1):
                return 0
            best = inf
            if parts:
                for d in range(4):
                    if d != last:
                        dr, dc = ((0, 1), (1, 0), (0, -1), (-1, 0))[d]
                        x, y, cost = r + dr, c + dc, 0
                        while 0 <= x < m and 0 <= y < n:
                            cost += grid[x][y]
                            best = min(best, cost + rest(x, y, parts - 1, d))
                            x, y = x + dr, y + dc
            return best
        cost = grid[0][0] + rest(0, 0, k + 1, -1)
        return -1 if cost == inf else cost
# == count-shadow-pairs-i
class Solution:
    def shadowPairs(self, nums):
        stack, total = [], 0
        for x in nums:
            while stack and stack[-1] > x:
                stack.pop()
            total += bisect_left(stack, x)
            stack.append(x)
        return total
# -- simple
class Solution:
    def shadowPairs(self, nums):
        n = len(nums)
        return sum(nums[i] < nums[j] and not any(nums[k] < nums[i] for k in range(i + 1, j)) for i in range(n) for j in range(i + 1, n))
# == count-shadow-pairs-ii
class Solution:
    def shadowPairs(self, nums):
        total = 0
        for i, x in enumerate(nums):
            limit = inf
            for y in nums[i + 1:]:
                if x < y <= limit:
                    limit = y
                    total += 1
        return total
# -- simple
class Solution:
    def shadowPairs(self, nums):
        n = len(nums)
        return sum(nums[i] < nums[j] and not any(nums[i] < nums[k] < nums[j] for k in range(i + 1, j)) for i in range(n) for j in range(i + 1, n))
# == maximum-pulse-value-after-one-subarray-rotation
class Solution:
    def maxValue(self, nums):
        total, best, most = 0, 0, [-inf, -inf]
        for i, x in enumerate(nums):
            sign = -1 if i % 2 else 1
            total += sign * x
            best = max(best, most[i % 2] - 2 * total)
            for end in range(2):
                most[end] = max(most[end], (-x if end else x) - sign * x + 2 * total)
        return total + best
# -- simple
class Solution:
    def maxValue(self, nums):
        pulse = lambda items: sum(items[::2]) - sum(items[1::2])
        n = len(nums)
        return max([pulse(nums)] + [pulse(nums[:l] + nums[l + 1:r + 1] + [nums[l]] + nums[r + 1:]) for l in range(n) for r in range(l + 1, n)])
# == lexicographically-largest-power-array
class Solution:
    def largestPower(self, nums):
        blocks, power = [nums], []
        for bit in range(14, -1, -1):
            total = 0
            for i, block in enumerate(blocks):
                have = [x for x in block if x >> bit & 1]
                total += len(have)
                if len(have) < len(block):
                    if have:
                        blocks[i:i + 1] = [have, [x for x in block if not x >> bit & 1]]
                    break
            power.append(total)
        return power
# -- simple
class Solution:
    def largestPower(self, nums):
        assert len(nums) <= 7
        def power(items):
            return [next((j for j, x in enumerate(items) if not x >> 14 - i & 1), len(items)) for i in range(15)]
        return max(map(power, permutations(nums)))
# == maximum-alternating-subarray-sum-with-one-deletion
class Solution:
    def maxAlternatingSum(self, nums):
        # Sums that end here, by whether one is deleted and the sign of the last one
        none = older = one = (-inf, -inf)
        best = -inf
        for x in nums:
            now = (max(0, none[1]) + x, none[0] - x)
            one = (max(one[1], older[1]) + x, max(one[0], older[0]) - x)
            older, none = none, now
            best = max(best, *none, *one)
        return best
# -- simple
class Solution:
    def maxAlternatingSum(self, nums):
        best = -inf
        for items in [nums] + [nums[:i] + nums[i + 1:] for i in range(len(nums))]:
            for i in range(len(items)):
                for j in range(i + 1, len(items) + 1):
                    best = max(best, sum(items[i:j:2]) - sum(items[i + 1:j:2]))
        return best
# == count-good-strings
class Solution:
    def countGoodStrings(self, n):
        mod = 10 ** 9 + 7
        def fibonacci(i):
            if i == 0:
                return 0, 1
            a, b = fibonacci(i // 2)
            c, d = a * (2 * b - a) % mod, (a * a + b * b) % mod
            return (d, (c + d) % mod) if i % 2 else (c, d)
        return 2 * fibonacci(n)[0] % mod
# -- simple
class Solution:
    def countGoodStrings(self, n):
        assert n <= 14
        @lru_cache(None)
        def good(s):
            return len(set(s)) == 1 and len(s) % 2 == 1 or any(s[i - 1] != s[i] and good(s[:i]) and good(s[i:]) for i in range(1, len(s)))
        return sum(good("".join(s)) for s in itertools.product("ab", repeat=n))
# == minimize-inversions-in-a-prefix-tree
class Solution:
    def minInversions(self, words, target):
        place = {index: i for i, index in enumerate(target)}
        items = sorted((word, place[i]) for i, word in enumerate(words))
        total = 0
        def walk(items, depth):
            """Adds the fewest inversions of these words, and gives their places in order."""
            nonlocal total
            groups = [list(group) for _, group in itertools.groupby(items, key=lambda item: item[0][depth:depth + 1])]
            own = None
            if len(groups[0][0][0]) == depth:
                own = groups.pop(0)[0][1]
            parts = [[group[0][1]] if len(group) == 1 else walk(group, depth + 1) for group in groups]
            size = len(parts)
            if size > 1:
                wrong = [[sum(len(b) - (len(b) - bisect_left(b, x)) for x in a) for b in parts] for a in parts]
                best = [0] + [inf] * ((1 << size) - 1)
                for mask in range(1 << size):
                    for i in range(size):
                        if not mask >> i & 1:
                            cost = best[mask] + sum(wrong[j][i] for j in range(size) if mask >> j & 1)
                            best[mask | 1 << i] = min(best[mask | 1 << i], cost)
                total += best[-1]
            merged = sorted(x for part in parts for x in part)
            if own is not None:
                at = bisect_left(merged, own)
                total += at
                merged.insert(at, own)
            return merged
        walk(items, 0)
        return total
# -- simple
class Solution:
    def minInversions(self, words, target):
        assert len(words) <= 7
        place = {index: i for i, index in enumerate(target)}
        def orders(prefix):
            own = [[place[words.index(prefix)]]] if prefix in words else [[]]
            nexts = [prefix + letter for letter in "abcdefghij" if any(word.startswith(prefix + letter) for word in words)]
            below = {x: orders(x) for x in nexts}
            return [own[0] + sum(parts, []) for order in permutations(nexts) for parts in itertools.product(*[below[x] for x in order])]
        return min(sum(a > b for a, b in combinations(order, 2)) for order in orders(""))
# == prime-subset-selection-ii
class Solution:
    def maxPrimeSubset(self, n, s):
        primes = [x for x in range(2, n + 1) if all(x % d for d in range(2, isqrt(x) + 1))]
        fewest = [[0] + [inf] * s]  # by the sum, for the last primes
        for p in reversed(primes):
            after = fewest[-1]
            fewest.append([min(after[i], after[i - p] + 1) if i >= p else after[i] for i in range(s + 1)])
        fewest.reverse()
        left = max(i for i in range(s + 1) if fewest[0][i] < inf)
        chosen = []
        for i, p in enumerate(primes):
            if left >= p and fewest[i + 1][left - p] + 1 == fewest[i][left]:
                chosen.append(p)
                left -= p
        return chosen
# -- simple
class Solution:
    def maxPrimeSubset(self, n, s):
        primes = [x for x in range(2, n + 1) if all(x % d for d in range(2, x))]
        assert len(primes) <= 14
        subsets = [chosen for size in range(len(primes) + 1) for chosen in combinations(primes, size) if sum(chosen) <= s]
        return list(min(subsets, key=lambda chosen: (-sum(chosen), len(chosen), chosen)))
# == count-frequency-staircase-subarrays-ii
class Solution:
    def countStaircase(self, nums):
        total = 0
        for start in range(len(nums)):
            rank, count, full = {}, {}, 0
            for x in nums[start:]:
                if x not in rank:
                    rank[x], count[x] = len(rank) + 1, 0
                count[x] += 1
                if count[x] > rank[x]:
                    break
                full += count[x] == rank[x]
                total += full == len(rank)
        return total
# -- simple
class Solution:
    def countStaircase(self, nums):
        total = 0
        for i in range(len(nums)):
            for j in range(i + 1, len(nums) + 1):
                part = nums[i:j]
                total += [part.count(x) for x in dict.fromkeys(part)] == list(range(1, len(set(part)) + 1))
        return total
# == minimum-operations-to-make-mountain-array-i
class Solution:
    def minOperations(self, nums):
        n, high = len(nums), max(nums) + len(nums)
        if n < 3:
            return -1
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
        n, high = len(nums), max(nums) + len(nums)
        if n < 3:
            return -1
        assert high <= 200
        @lru_cache(None)
        def least(i, before, falling):
            if i == n:
                return 0 if falling else inf
            options = [abs(nums[i] - x) + least(i + 1, x, falling) for x in (range(1, before) if falling else range(before + 1, high + 1))]
            if not falling and i > 1:
                options += [abs(nums[i] - x) + least(i + 1, x, True) for x in range(1, before)]
            return min(options, default=inf)
        return least(0, 0, False)
# == minimum-set-bits-in-a-valid-integer
class Solution:
    def minSetBits(self, nums, k):
        windows, last = set(), [-1] * 17  # where each bit was missing last
        for i, x in enumerate(nums):
            for bit in range(17):
                if not x >> bit & 1:
                    last[bit] = i
            if i >= k - 1:
                windows.add(sum(1 << bit for bit in range(17) if last[bit] <= i - k))
        if 0 in windows:
            return -1
        needed = []
        for x in sorted(windows, key=int.bit_count):
            if not any(x & y == y for y in needed):
                needed.append(x)
        best = 17
        def go(y, count):
            nonlocal best
            if count >= best:
                return
            x = next((x for x in needed if not x & y), None)
            if x is None:
                best = count
                return
            for bit in range(17):
                if x >> bit & 1:
                    go(y | 1 << bit, count + 1)
        go(0, 0)
        return best
# -- simple
class Solution:
    def minSetBits(self, nums, k):
        windows = {reduce(operator.and_, nums[i:i + k]) for i in range(len(nums) - k + 1)}
        return min((bin(y).count("1") for y in range(1, 1 << max(nums).bit_length()) if all(x & y for x in windows)), default=-1)
# == earliest-signal-activation-times
class Solution:
    def earliestActivationTimes(self, n, edges, requiredSignals):
        near = [[] for _ in range(n)]
        for a, b, delay in edges:
            near[a].append((b, delay))
        answer, left = [-1] * n, requiredSignals[:]
        left[0] = 1
        heap = [(0, 0)]
        while heap:
            time, node = heappop(heap)
            left[node] -= 1
            if left[node] == 0:
                answer[node] = time
                for other, delay in near[node]:
                    heappush(heap, (time + delay, other))
        return answer
# -- simple
class Solution:
    def earliestActivationTimes(self, n, edges, requiredSignals):
        times = [0] + [inf] * (n - 1)
        for _ in range(n + 1):
            for node in range(1, n):
                signals = sorted(times[a] + delay for a, b, delay in edges if b == node)
                needed = requiredSignals[node]
                times[node] = signals[needed - 1] if len(signals) >= needed else inf
        return [-1 if time == inf else time for time in times]
# == minimum-cost-to-delete-array
class Solution:
    def minCost(self, nums):
        # The ends are always paid, and any even number of the others can be
        middle = nums[1:-1]
        paid = sum(x for x in middle if x < 0)
        if sum(x < 0 for x in middle) % 2:
            paid += min(abs(x) for x in middle)
        return nums[0] + nums[-1] + paid
# -- simple
class Solution:
    def minCost(self, nums):
        assert len(nums) <= 11
        @lru_cache(None)
        def least(items):
            if not items:
                return 0
            return min([items[i] + items[j] + least(items[:i] + items[j + 1:]) for i, j in combinations(range(len(items)), 2)], default=inf)
        return least(tuple(nums))
# == weighted-range-sum-queries
class Solution:
    def rangeWeightedSum(self, nums, queries):
        n = len(nums)
        plain, weighted = [0] * (n + 1), [0] * (n + 1)
        def add(i, more):
            at = i + 1
            while at <= n:
                plain[at] += more
                weighted[at] += more * i
                at += at & -at
        def before(i):
            a = b = 0
            while i:
                a += plain[i]
                b += weighted[i]
                i &= i - 1
            return a, b
        for i, x in enumerate(nums):
            add(i, x)
        answer = []
        for kind, a, b in queries:
            if kind == 1:
                add(a, b - nums[a])
                nums[a] = b
            else:
                (p, q), (r, s) = before(a), before(b + 1)
                answer.append(s - q - (a - 1) * (r - p))
        return answer
# -- simple
class Solution:
    def rangeWeightedSum(self, nums, queries):
        answer = []
        for kind, a, b in queries:
            if kind == 1:
                nums[a] = b
            else:
                answer.append(sum((i - a + 1) * nums[i] for i in range(a, b + 1)))
        return answer
# == sum-of-subarray-extremum-ratios-iv
class Solution:
    def extremumRatioSum(self, nums):
        total = 0
        for i in range(len(nums)):
            low = high = nums[i]
            for x in nums[i:]:
                if x < low:
                    low = x
                elif x > high:
                    high = x
                total += high // low
        return total
# -- simple
class Solution:
    def extremumRatioSum(self, nums):
        n = len(nums)
        return sum(max(nums[i:j]) // min(nums[i:j]) for i in range(n) for j in range(i + 1, n + 1))
# == number-of-subarrays-with-bitwise-and-equal-to-gcd-ii
class Solution:
    def countSubarrays(self, nums, queries):
        n = len(nums)
        by_end = [[] for _ in range(n)]
        for q, (l, r) in enumerate(queries):
            by_end[r].append((l, q))
        good, answer = [0] * n, [0] * len(queries)  # good[l]: how many good ones start at l and end up to here
        parts = []  # (and, gcd, first start) for the subarrays that end here
        for i, x in enumerate(nums):
            later = []
            for both, divisor, start in parts + [(x, x, i)]:
                now = (both & x, gcd(divisor, x))
                if not later or later[-1][:2] != now:
                    later.append((*now, start))
            parts = later
            for (both, divisor, start), end in zip(parts, [part[2] for part in parts[1:]] + [i + 1]):
                if both == divisor:
                    for l in range(start, end):
                        good[l] += 1
            for l, q in by_end[i]:
                answer[q] = sum(good[l:i + 1])
        return answer
# -- simple
class Solution:
    def countSubarrays(self, nums, queries):
        return [sum(reduce(operator.and_, nums[i:j]) == gcd(*nums[i:j]) for i in range(l, r + 1) for j in range(i + 1, r + 2)) for l, r in queries]
