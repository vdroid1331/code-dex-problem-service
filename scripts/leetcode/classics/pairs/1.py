# == maximize-count-of-distinct-primes-after-split
class Solution:
    def maximumCount(self, nums, queries):
        limit = 10 ** 5 + 1
        prime = bytearray([1]) * limit
        prime[0] = prime[1] = 0
        for i in range(2, 317):
            if prime[i]:
                prime[i * i::i] = bytes(len(range(i * i, limit, i)))
        answer = []
        for at, value in queries:
            nums[at] = value
            first, last = {}, {}
            for i, x in enumerate(nums):
                if prime[x]:
                    first.setdefault(x, i)
                    last[x] = i
            # A prime counts twice for every split between its first and last place
            change = [0] * (len(nums) + 1)
            for x, i in first.items():
                change[i + 1] += 1
                change[last[x] + 1] -= 1
            answer.append(len(first) + max(accumulate(change[:len(nums)])))
        return answer
# -- simple
class Solution:
    def maximumCount(self, nums, queries):
        is_prime = lambda x: x > 1 and all(x % d for d in range(2, int(x ** 0.5) + 1))
        count = lambda part: len({x for x in part if is_prime(x)})
        answer = []
        for at, value in queries:
            nums[at] = value
            answer.append(max(count(nums[:k]) + count(nums[k:]) for k in range(1, len(nums))))
        return answer
# == maximum-good-subtree-score
class Solution:
    def goodSubtreeSum(self, vals, par):
        n = len(vals)
        children = [[] for _ in range(n)]
        for i in range(1, n):
            children[par[i]].append(i)
        order = [0]
        for node in order:
            order.extend(children[node])
        inside = [[] for _ in range(n)]
        total = 0
        for node in reversed(order):
            digits = str(vals[node])
            if len(set(digits)) == len(digits):
                inside[node].append((sum(1 << int(d) for d in digits), vals[node]))
            for child in children[node]:
                inside[node] += inside[child]
            best = {0: 0}
            for mask, value in inside[node]:
                for used, score in list(best.items()):
                    if not used & mask and best.get(used | mask, -1) < score + value:
                        best[used | mask] = score + value
            total += max(best.values())
        return total % (10 ** 9 + 7)
# -- simple
class Solution:
    def goodSubtreeSum(self, vals, par):
        n, total = len(vals), 0
        def above(node):
            while node != -1:
                yield node
                node = par[node]
        for root in range(n):
            nodes = [i for i in range(n) if root in above(i)]
            best = 0
            for size in range(1, len(nodes) + 1):
                for chosen in combinations(nodes, size):
                    digits = "".join(str(vals[i]) for i in chosen)
                    if len(set(digits)) == len(digits):
                        best = max(best, sum(vals[i] for i in chosen))
            total += best
        return total % (10 ** 9 + 7)
# == count-prime-gap-balanced-subarrays
class Solution:
    def primeSubarray(self, nums, k):
        is_prime = lru_cache(None)(lambda x: x > 1 and all(x % d for d in range(2, isqrt(x) + 1)))
        primes = []  # places of the primes in the window
        low, high = deque(), deque()
        left = total = 0
        for i, x in enumerate(nums):
            if is_prime(x):
                primes.append(i)
                while low and nums[low[-1]] >= x:
                    low.pop()
                while high and nums[high[-1]] <= x:
                    high.pop()
                low.append(i)
                high.append(i)
                while nums[high[0]] - nums[low[0]] > k:
                    left += 1
                    if low[0] < left:
                        low.popleft()
                    if high[0] < left:
                        high.popleft()
            if len(primes) > 1 and primes[-2] >= left:
                total += primes[-2] - left + 1
        return total
# -- simple
class Solution:
    def primeSubarray(self, nums, k):
        is_prime = lambda x: x > 1 and all(x % d for d in range(2, isqrt(x) + 1))
        total = 0
        for i in range(len(nums)):
            for j in range(i, len(nums)):
                primes = [x for x in nums[i:j + 1] if is_prime(x)]
                total += len(primes) > 1 and max(primes) - min(primes) <= k
        return int(total)
# == inverse-coin-change
class Solution:
    def findCoins(self, numWays):
        ways = [1] + [0] * len(numWays)
        coins = []
        for i, wanted in enumerate(numWays, 1):
            if wanted == ways[i]:
                continue
            if wanted != ways[i] + 1:
                return []
            coins.append(i)
            for amount in range(i, len(ways)):
                ways[amount] += ways[amount - i]
        return coins
# -- simple
class Solution:
    def findCoins(self, numWays):
        n = len(numWays)
        assert n <= 12
        def ways(coins, amount):
            if not coins:
                return int(amount == 0)
            return sum(ways(coins[1:], amount - used) for used in range(0, amount + 1, coins[0]))
        for size in range(n + 1):
            for coins in combinations(range(1, n + 1), size):
                if all(ways(coins, i) == wanted for i, wanted in enumerate(numWays, 1)):
                    return list(coins)
        return []
# == minimum-increments-to-equalize-leaf-paths
class Solution:
    def minIncrease(self, n, edges, cost):
        near = [[] for _ in range(n)]
        for a, b in edges:
            near[a].append(b)
            near[b].append(a)
        parent = [-1] * n
        order = [0]
        for node in order:
            for other in near[node]:
                if other != parent[node]:
                    parent[other] = node
                    order.append(other)
        longest = [[] for _ in range(n)]
        total = 0
        for node in reversed(order):
            most = max(longest[node], default=0)
            total += sum(x < most for x in longest[node])
            if node:
                longest[parent[node]].append(most + cost[node])
        return total
# -- simple
class Solution:
    def minIncrease(self, n, edges, cost):
        near = {i: [a + b - i for a, b in edges if i in (a, b)] for i in range(n)}
        paths = []
        def walk(node, path):
            path = path + [node]
            nexts = [x for x in near[node] if x not in path]
            if not nexts:
                paths.append(path)
            for x in nexts:
                walk(x, path)
        walk(0, [])
        total = {tuple(path): sum(cost[i] for i in path) for path in paths}
        goal = max(total.values())
        @lru_cache(None)
        def fewest(depth, path, left):
            """The fewest changes below the start of the path, when every leaf there has to end at the goal."""
            node = path[-1]
            below = [p for p in paths if tuple(p[:len(path)]) == path]
            best = inf
            for more in {0} | {left - sum(cost[i] for i in p[depth:]) for p in below}:
                rest = left - cost[node] - more
                if more < 0 or rest < 0:
                    continue
                nexts = {tuple(p[:len(path) + 1]) for p in below if len(p) > len(path)}
                if nexts or rest == 0:
                    best = min(best, (more > 0) + sum(fewest(depth + 1, p, rest) for p in nexts))
            return best
        return fewest(0, (0,), goal)
# == minimum-time-to-transport-all-individuals
class Solution:
    def minTime(self, n, k, m, time, mul):
        groups = [mask for mask in range(1, 1 << n) if mask.bit_count() <= k]
        slowest = {mask: max(time[i] for i in range(n) if mask >> i & 1) for mask in groups}
        full = (1 << n) - 1
        heap = [(0.0, full, 0)]  # who is left, and the stage. The boat is at the camp
        done = set()
        while heap:
            spent, left, stage = heappop(heap)
            if left == 0:
                return spent
            if (left, stage) in done:
                continue
            done.add((left, stage))
            for group in groups:
                if group & left != group:
                    continue
                trip = slowest[group] * mul[stage]
                rest, now = left ^ group, (stage + int(trip)) % m
                if rest == 0:
                    heappush(heap, (spent + trip, 0, now))
                    continue
                for i in range(n):
                    if not rest >> i & 1:
                        back = time[i] * mul[now]
                        heappush(heap, (spent + trip + back, rest | 1 << i, (now + int(back)) % m))
        return -1.0
# -- simple
class Solution:
    def minTime(self, n, k, m, time, mul):
        assert n <= 5
        people = range(n)
        states = [(frozenset(c), stage) for size in range(n + 1) for c in combinations(people, size) for stage in range(m)]
        best = {state: 0.0 if not state[0] else inf for state in states}
        changed = True
        while changed:
            changed = False
            for left, stage in states:
                for size in range(1, k + 1):
                    for group in combinations(left, size):
                        trip = max(time[i] for i in group) * mul[stage]
                        rest, now = left - set(group), (stage + math.floor(trip)) % m
                        options = [trip] if not rest else [trip + time[i] * mul[now] + best[rest | {i}, (now + math.floor(time[i] * mul[now])) % m] for i in people if i not in rest]
                        if min(options) < best[left, stage] - 1e-9:
                            best[left, stage] = min(options)
                            changed = True
        answer = best[frozenset(people), 0]
        return -1.0 if answer == inf else answer
# == minimum-cost-path-with-alternating-directions-ii
class Solution:
    def minCost(self, m, n, waitCost):
        waitCost[0][0] = waitCost[-1][-1] = 0
        row = [inf] * n
        for i in range(m):
            for j in range(n):
                before = 0 if i == j == 0 else min(row[j], row[j - 1] if j else inf)
                row[j] = before + (i + 1) * (j + 1) + waitCost[i][j]
        return row[-1]
# -- simple
class Solution:
    def minCost(self, m, n, waitCost):
        def go(i, j):
            if (i, j) == (m - 1, n - 1):
                return 0
            return min((waitCost[i][j] if i + j else 0) + (a + 1) * (b + 1) + go(a, b) for a, b in ((i + 1, j), (i, j + 1)) if a < m and b < n)
        return 1 + go(0, 0)
# == minimum-time-to-reach-destination-in-directed-graph
class Solution:
    def minTime(self, n, edges):
        near = [[] for _ in range(n)]
        for a, b, start, end in edges:
            near[a].append((b, start, end))
        heap, done = [(0, 0)], set()
        while heap:
            time, node = heappop(heap)
            if node == n - 1:
                return time
            if node in done:
                continue
            done.add(node)
            for other, start, end in near[node]:
                if time <= end:
                    heappush(heap, (max(time, start) + 1, other))
        return -1
# -- simple
class Solution:
    def minTime(self, n, edges):
        last = max([edge[3] for edge in edges], default=0)
        assert last <= 5000
        there = {0}
        for time in range(last + 2):
            if n - 1 in there:
                return time
            there |= {b for a, b, start, end in edges if a in there and start <= time <= end}
        return -1
# == minimum-stability-factor-of-array
class Solution:
    def minStable(self, nums, maxC):
        n = len(nums)
        table = [nums]
        while 2 << len(table) - 1 <= n:
            half = 1 << len(table) - 1
            before = table[-1]
            table.append([gcd(before[i], before[i + half]) for i in range(len(before) - half)])
        def common(left, right):
            level = (right - left + 1).bit_length() - 1
            return gcd(table[level][left], table[level][right - (1 << level) + 1])
        def is_enough(length):
            changes, start = 0, 0
            for right in range(n):
                if right - start >= length and common(right - length, right) > 1:
                    changes += 1
                    start = right + 1
            return changes <= maxC
        low, high = 0, n
        while low < high:
            middle = (low + high) // 2
            if is_enough(middle):
                high = middle
            else:
                low = middle + 1
        return low
# -- simple
class Solution:
    def minStable(self, nums, maxC):
        n = len(nums)
        assert n <= 10
        best = n
        for size in range(min(maxC, n) + 1):
            for chosen in combinations(range(n), size):
                now = [1 if i in chosen else x for i, x in enumerate(nums)]
                best = min(best, max([j - i for i in range(n) for j in range(i + 1, n + 1) if gcd(*now[i:j]) > 1], default=0))
        return best
# == minimum-moves-to-reach-target-in-grid
class Solution:
    def minMoves(self, sx, sy, tx, ty):
        moves = 0
        while (tx, ty) != (sx, sy):
            if tx < sx or ty < sy or tx == ty == 0:
                return -1
            if tx == ty:
                if sx == 0:
                    tx = 0
                elif sy == 0:
                    ty = 0
                else:
                    return -1
            elif max(tx, ty) >= 2 * min(tx, ty):
                if max(tx, ty) % 2:
                    return -1
                if tx > ty:
                    tx //= 2
                else:
                    ty //= 2
            elif tx > ty:
                tx -= ty
            else:
                ty -= tx
            moves += 1
        return moves
# -- simple
class Solution:
    def minMoves(self, sx, sy, tx, ty):
        assert tx * ty <= 10 ** 6
        now, seen, moves = {(sx, sy)}, set(), 0
        while now:
            if (tx, ty) in now:
                return moves
            seen |= now
            now = {(a, b) for x, y in now for a, b in ((x + max(x, y), y), (x, y + max(x, y))) if a <= tx and b <= ty} - seen
            moves += 1
        return -1
# == longest-palindromic-path-in-graph
class Solution:
    def maxLen(self, n, edges, label):
        near = [0] * n
        for a, b in edges:
            near[a] |= 1 << b
            near[b] |= 1 << a
        same = [sum(1 << j for j in range(n) if label[j] == label[i]) for i in range(n)]
        now = {(1 << i, i, i) for i in range(n)}
        pairs = {(1 << a | 1 << b, min(a, b), max(a, b)) for a, b in edges if label[a] == label[b]}
        best = 1
        for length, states in ((1, now), (2, pairs)):
            while states:
                best = max(best, length)
                larger = set()
                for mask, a, b in states:
                    for x in range(n):
                        if near[a] >> x & 1 and not mask >> x & 1:
                            options = near[b] & same[x] & ~mask & ~(1 << x)
                            while options:
                                bit = options & -options
                                options ^= bit
                                y = bit.bit_length() - 1
                                larger.add((mask | 1 << x | bit, min(x, y), max(x, y)))
                states = larger
                length += 2
        return best
# -- simple
class Solution:
    def maxLen(self, n, edges, label):
        assert n <= 7
        near = {i: [a + b - i for a, b in edges if i in (a, b)] for i in range(n)}
        def walk(path):
            text = "".join(label[i] for i in path)
            best = len(text) if text == text[::-1] else 0
            return max([best] + [walk(path + [x]) for x in near[path[-1]] if x not in path])
        return max(walk([i]) for i in range(n))
# == number-of-integers-with-popcount-depth-equal-to-k-i
class Solution:
    def popcountDepth(self, n, k):
        if k == 0:
            return 1
        depth = [0, 0]
        for x in range(2, 65):
            depth.append(depth[x.bit_count()] + 1)
        def with_bits(ones):
            """How many of 0 to n have this many ones."""
            total, seen = 0, 0
            for bit in range(n.bit_length() - 1, -1, -1):
                if n >> bit & 1:
                    if ones >= seen:
                        total += comb(bit, ones - seen)
                    seen += 1
            return total + (seen == ones)
        total = sum(with_bits(ones) for ones in range(1, 60) if depth[ones] == k - 1)
        return total - (k == 1)  # 1 itself has depth 0
# -- simple
class Solution:
    def popcountDepth(self, n, k):
        assert n <= 100000
        def depth(x):
            return 0 if x == 1 else 1 + depth(bin(x).count("1"))
        return sum(depth(x) == k for x in range(1, n + 1))
# == number-of-integers-with-popcount-depth-equal-to-k-ii
class Solution:
    def popcountDepth(self, nums, queries):
        def depth_of(x):
            steps = 0
            while x != 1:
                x = x.bit_count()
                steps += 1
            return steps
        depth = bytearray(map(depth_of, nums))
        answer = []
        for kind, *rest in queries:
            if kind == 1:
                answer.append(depth.count(rest[2], rest[0], rest[1] + 1))
            else:
                depth[rest[0]] = depth_of(rest[1])
        return answer
# -- simple
class Solution:
    def popcountDepth(self, nums, queries):
        def depth(x):
            return 0 if x == 1 else 1 + depth(bin(x).count("1"))
        answer = []
        for query in queries:
            if query[0] == 1:
                answer.append(sum(depth(nums[j]) == query[3] for j in range(query[1], query[2] + 1)))
            else:
                nums[query[1]] = query[2]
        return answer
# == partition-array-for-maximum-xor-and-and
class Solution:
    def maximizeXorAndXor(self, nums):
        n, best = len(nums), 0
        for mask in range(1 << n):
            both, rest, total = -1, [], 0
            for i, x in enumerate(nums):
                if mask >> i & 1:
                    both &= x
                else:
                    rest.append(x)
                    total ^= x
            # a + (a ^ total) is total + 2 * (a & ~total)
            basis, most = [], 0
            for x in rest:
                x &= ~total
                for other in basis:
                    x = min(x, x ^ other)
                if x:
                    basis.append(x)
            for x in sorted(basis, reverse=True):
                most = max(most, most ^ x)
            best = max(best, (both if mask else 0) + total + 2 * most)
        return best
# -- simple
class Solution:
    def maximizeXorAndXor(self, nums):
        assert len(nums) <= 9
        best = 0
        for parts in itertools.product(range(3), repeat=len(nums)):
            a, b, c = ([x for x, part in zip(nums, parts) if part == p] for p in range(3))
            best = max(best, reduce(operator.xor, a, 0) + (reduce(operator.and_, b) if b else 0) + reduce(operator.xor, c, 0))
        return best
# == threshold-majority-queries
class Solution:
    def subarrayMajority(self, nums, queries):
        answer = []
        for left, right, threshold in queries:
            count = Counter(nums[left:right + 1])
            most = max(count.values())
            answer.append(min(x for x, times in count.items() if times == most) if most >= threshold else -1)
        return answer
# -- simple
class Solution:
    def subarrayMajority(self, nums, queries):
        answer = []
        for left, right, threshold in queries:
            best = (0, 0)
            for i in range(left, right + 1):
                best = max(best, (sum(nums[j] == nums[i] for j in range(left, right + 1)), -nums[i]))
            answer.append(-best[1] if best[0] >= threshold else -1)
        return answer
# == minimum-time-to-activate-string
class Solution:
    def minTime(self, s, order, k):
        n = len(s)
        places, valid = [-1, n], 0
        for time, at in enumerate(order):
            i = bisect_left(places, at)
            valid += (at - places[i - 1]) * (places[i] - at)
            places.insert(i, at)
            if valid >= k:
                return time
        return -1
# -- simple
class Solution:
    def minTime(self, s, order, k):
        letters, n = list(s), len(s)
        for time, at in enumerate(order):
            letters[at] = "*"
            if sum("*" in letters[i:j] for i in range(n) for j in range(i + 1, n + 1)) >= k:
                return time
        return -1
# == next-special-palindrome-number
class Solution:
    def specialPalindrome(self, n):
        found = []
        for size in range(1, 5):
            for digits in combinations(range(1, 10), size):
                if sum(digits) > 17 or sum(d % 2 for d in digits) > 1:
                    continue
                middle = "".join(str(d) for d in digits if d % 2)
                counts = {str(d): d // 2 for d in digits}
                def halves(left):
                    if left == 0:
                        yield ""
                    for d in counts:
                        if counts[d]:
                            counts[d] -= 1
                            for rest in halves(left - 1):
                                yield d + rest
                            counts[d] += 1
                found += [int(half + middle + half[::-1]) for half in halves(sum(counts.values()))]
        return min(x for x in found if x > n)
# -- simple
class Solution:
    def specialPalindrome(self, n):
        assert n <= 600000 or 1000000 > n > 666666 - 1
        while True:
            n += 1
            text = str(n)
            if text == text[::-1] and all(text.count(d) == int(d) for d in text):
                return n
# == minimum-sensors-to-cover-grid
class Solution:
    def minSensors(self, n, m, k):
        side = 2 * k + 1
        return ((n + side - 1) // side) * ((m + side - 1) // side)
# -- simple
class Solution:
    def minSensors(self, n, m, k):
        assert n * m <= (25 if k else 12)
        cells = list(itertools.product(range(n), range(m)))
        for size in range(1, n * m + 1):
            for sensors in combinations(cells, size):
                if all(any(max(abs(a - c), abs(b - d)) <= k for c, d in sensors) for a, b in cells):
                    return size
# == number-of-perfect-pairs
class Solution:
    def perfectPairs(self, nums):
        nums = sorted(map(abs, nums))
        left = total = 0
        for i, x in enumerate(nums):
            while nums[left] * 2 < x:
                left += 1
            total += i - left
        return total
# -- simple
class Solution:
    def perfectPairs(self, nums):
        return sum(min(abs(a - b), abs(a + b)) <= min(abs(a), abs(b)) and max(abs(a - b), abs(a + b)) >= max(abs(a), abs(b)) for a, b in combinations(nums, 2))
# == minimum-sum-after-divisible-sum-deletions
class Solution:
    def minArraySum(self, nums, k):
        best, total, left = {0: 0}, 0, 0
        for x in nums:
            total = (total + x) % k
            left = min(left + x, best.get(total, inf))
            best[total] = left
        return left
# -- simple
class Solution:
    def minArraySum(self, nums, k):
        assert len(nums) <= 12
        @lru_cache(None)
        def least(items):
            return min([sum(items)] + [least(items[:i] + items[j:]) for i in range(len(items)) for j in range(i + 1, len(items) + 1) if sum(items[i:j]) % k == 0])
        return least(tuple(nums))
# == two-letter-card-game
class Solution:
    def score(self, cards, x):
        both = cards.count(x + x)
        first = Counter(card[1] for card in cards if card[0] == x != card[1])
        second = Counter(card[0] for card in cards if card[1] == x != card[0])
        def pairs(count, more):
            total = sum(count.values()) + more
            return min(total // 2, total - max([more, *count.values()]))
        return max(pairs(first, i) + pairs(second, j) for i in range(both + 1) for j in {both - i, max(0, both - i - 1)})
# -- simple
class Solution:
    def score(self, cards, x):
        cards = [card for card in cards if x in card]
        assert len(cards) <= 11
        def most(left):
            if len(left) < 2:
                return 0
            card, rest = left[0], left[1:]
            return max([most(rest)] + [1 + most(rest[:i] + rest[i + 1:]) for i, other in enumerate(rest) if (card[0] != other[0]) + (card[1] != other[1]) == 1])
        return most(cards)
# == maximum-product-of-two-integers-with-no-common-bits
class Solution:
    def maxProduct(self, nums):
        nums = sorted(set(nums), reverse=True)
        best = 0
        for i, a in enumerate(nums):
            if a * a <= best:
                break
            for b in nums[i + 1:]:
                if a * b <= best:
                    break
                if a & b == 0:
                    best = a * b
        return best
# -- simple
class Solution:
    def maxProduct(self, nums):
        return max([a * b for a, b in combinations(nums, 2) if a & b == 0], default=0)
# == sum-of-beautiful-subsequences
class Solution:
    def totalBeauty(self, nums):
        mod = 10 ** 9 + 7
        places = defaultdict(list)
        for i, x in enumerate(nums):
            for d in range(1, isqrt(x) + 1):
                if x % d == 0:
                    places[d].append(x)
                    if d * d != x:
                        places[x // d].append(x)
        def phi(x):
            result, d = x, 2
            while d * d <= x:
                if x % d == 0:
                    result -= result // d
                    while x % d == 0:
                        x //= d
                d += 1
            return result - result // x if x > 1 else result
        total = 0
        # The sum of phi(d) over the divisors d of g is g
        for d, items in places.items():
            rank = {x: i + 1 for i, x in enumerate(sorted(set(items)))}
            tree = [0] * (len(rank) + 1)
            count = 0
            for x in items:
                i, ways = rank[x] - 1, 1
                while i:
                    ways += tree[i]
                    i &= i - 1
                i = rank[x]
                while i < len(tree):
                    tree[i] += ways
                    i += i & -i
                count += ways
            total += phi(d) * count
        return total % mod
# -- simple
class Solution:
    def totalBeauty(self, nums):
        assert len(nums) <= 14
        return sum(gcd(*c) for size in range(1, len(nums) + 1) for c in combinations(nums, size) if all(x < y for x, y in zip(c, c[1:]))) % (10 ** 9 + 7)
# == count-bowl-subarrays
class Solution:
    def bowlSubarrays(self, nums):
        stack, total = [], 0
        for i, x in enumerate(nums):
            while stack and nums[stack[-1]] < x:
                total += i - stack.pop() >= 2
            total += bool(stack) and i - stack[-1] >= 2
            stack.append(i)
        return total
# -- simple
class Solution:
    def bowlSubarrays(self, nums):
        n = len(nums)
        return sum(min(nums[i], nums[j]) > max(nums[i + 1:j]) for i in range(n) for j in range(i + 2, n))
# == count-binary-palindromic-numbers
class Solution:
    def countBinaryPalindromes(self, n):
        if n == 0:
            return 1
        length = n.bit_length()
        total = 1 + sum(1 << (size - 1) // 2 for size in range(1, length))
        half = (length + 1) // 2
        first = n >> length - half
        text = bin(first)[2:]
        whole = int(text + text[:length - half][::-1], 2)
        return total + first - (1 << half - 1) + (whole <= n)
# -- simple
class Solution:
    def countBinaryPalindromes(self, n):
        assert n <= 200000
        return sum(bin(x)[2:] == bin(x)[:1:-1] for x in range(n + 1))
# == generate-schedule
class Solution:
    def generateSchedule(self, n):
        if n < 5:
            return []
        rng = random.Random(7)
        left = [[a, b] for a in range(n) for b in range(n) if a != b]
        rng.shuffle(left)
        path = [left.pop()]
        apart = lambda x, y: x[0] not in y and x[1] not in y
        while left:
            end = path[-1]
            i = next((i for i in range(len(left) - 1, -1, -1) if apart(left[i], end)), None)
            if i is not None:
                path.append(left.pop(i))
                continue
            # Turns a part around, so that the path has another end
            at = rng.choice([i for i in range(len(path) - 2) if apart(path[i], end)])
            path[at + 1:] = path[:at:-1]
        return path
# -- simple
class Solution:
    def generateSchedule(self, n):
        assert n <= 6
        matches = [[a, b] for a in range(n) for b in range(n) if a != b]
        def go(path, left):
            if not left:
                return path
            for match in sorted(left, key=lambda x: sum(not set(x) & set(y) for y in left)):
                if not path or not set(match) & set(path[-1]):
                    found = go(path + [match], [x for x in left if x != match])
                    if found:
                        return found
            return None
        return go([], matches) or []
# == maximum-xor-of-subsequences
class Solution:
    def maxXorSubsequences(self, nums):
        basis = []
        for x in nums:
            for other in basis:
                x = min(x, x ^ other)
            if x:
                basis.append(x)
        best = 0
        for x in sorted(basis, reverse=True):
            best = max(best, best ^ x)
        return best
# -- simple
class Solution:
    def maxXorSubsequences(self, nums):
        assert len(nums) <= 9
        found = [reduce(operator.xor, c, 0) for size in range(len(nums) + 1) for c in combinations(nums, size)]
        return max(a ^ b for a in found for b in found)
# == subsequence-sum-after-capping-elements
class Solution:
    def subsequenceSumAfterCapping(self, nums, k):
        nums.sort()
        n, sums, at, answer = len(nums), 1, 0, []
        for x in range(1, n + 1):
            while at < n and nums[at] < x:
                sums |= sums << nums[at]
                at += 1
            sums &= (1 << k + 1) - 1
            answer.append(any(sums >> k - j * x & 1 for j in range(min(n - at, k // x) + 1)))
        return answer
# -- simple
class Solution:
    def subsequenceSumAfterCapping(self, nums, k):
        answer = []
        for x in range(1, len(nums) + 1):
            sums = {0}
            for value in nums:
                sums |= {s + min(value, x) for s in sums}
            answer.append(k in sums)
        return answer
# == number-of-stable-subsequences
class Solution:
    def countStableSubsequences(self, nums):
        mod = 10 ** 9 + 7
        one, two = [0, 0], [0, 0]  # by the parity at the end, and how often it is there in a row
        for x in nums:
            p = x % 2
            one[p], two[p] = (one[p] + 1 + one[1 - p] + two[1 - p]) % mod, (two[p] + one[p]) % mod
        return (sum(one) + sum(two)) % mod
# -- simple
class Solution:
    def countStableSubsequences(self, nums):
        assert len(nums) <= 15
        return sum(all(not a % 2 == b % 2 == c % 2 for a, b, c in zip(s, s[1:], s[2:])) for size in range(1, len(nums) + 1) for s in combinations(nums, size))
# == maximize-alternating-sum-using-swaps
class Solution:
    def maxAlternatingSum(self, nums, swaps):
        parent = list(range(len(nums)))
        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x
        for a, b in swaps:
            parent[find(a)] = find(b)
        groups = defaultdict(list)
        for i in range(len(nums)):
            groups[find(i)].append(i)
        total = 0
        for places in groups.values():
            values = sorted((nums[i] for i in places), reverse=True)
            even = sum(i % 2 == 0 for i in places)
            total += sum(values[:even]) - sum(values[even:])
        return total
# -- simple
class Solution:
    def maxAlternatingSum(self, nums, swaps):
        assert len(nums) <= 7
        seen, open_items = {tuple(nums)}, [tuple(nums)]
        for items in open_items:
            for a, b in swaps:
                other = list(items)
                other[a], other[b] = other[b], other[a]
                if tuple(other) not in seen:
                    seen.add(tuple(other))
                    open_items.append(tuple(other))
        return max(sum(items[::2]) - sum(items[1::2]) for items in seen)
# == maximum-partition-factor
class Solution:
    def maxPartitionFactor(self, points):
        n = len(points)
        if n == 2:
            return 0
        away = [[abs(a - c) + abs(b - d) for c, d in points] for a, b in points]
        def can(least):
            side = [None] * n
            for start in range(n):
                if side[start] is not None:
                    continue
                side[start], stack = 0, [start]
                while stack:
                    a = stack.pop()
                    for b in range(n):
                        if a != b and away[a][b] < least:
                            if side[b] is None:
                                side[b] = 1 - side[a]
                                stack.append(b)
                            elif side[b] == side[a]:
                                return False
            return True
        options = sorted({away[a][b] for a in range(n) for b in range(a)})
        low, high = 0, len(options) - 1
        while low < high:
            middle = (low + high + 1) // 2
            if can(options[middle]):
                low = middle
            else:
                high = middle - 1
        return options[low]
# -- simple
class Solution:
    def maxPartitionFactor(self, points):
        n, best = len(points), 0
        assert n <= 11
        for mask in range(1, (1 << n) - 1):
            same = [abs(a[0] - b[0]) + abs(a[1] - b[1]) for (i, a), (j, b) in combinations(enumerate(points), 2) if mask >> i & 1 == mask >> j & 1]
            best = max(best, min(same, default=0))
        return best
# == count-ways-to-choose-coprime-integers-from-rows
class Solution:
    def countCoprime(self, mat):
        ways = {0: 1}
        for row in mat:
            now = Counter()
            for x, times in Counter(row).items():
                for d, count in ways.items():
                    now[gcd(d, x)] += count * times
            ways = {d: count % (10 ** 9 + 7) for d, count in now.items()}
        return ways.get(1, 0)
# -- simple
class Solution:
    def countCoprime(self, mat):
        assert math.prod(map(len, mat)) <= 100000
        return sum(gcd(*chosen) == 1 for chosen in itertools.product(*mat)) % (10 ** 9 + 7)
# == minimum-time-to-complete-all-deliveries
class Solution:
    def minimumTime(self, d, r):
        both = lcm(*r)
        low, high = 0, 4 * sum(d) + 4
        while low < high:
            time = (low + high) // 2
            if d[0] <= time - time // r[0] and d[1] <= time - time // r[1] and sum(d) <= time - time // both:
                high = time
            else:
                low = time + 1
        return low
# -- simple
class Solution:
    def minimumTime(self, d, r):
        assert max(d) <= 100
        done, hour = {(0, 0)}, 0
        while tuple(d) not in done:
            hour += 1
            done |= {(a + 1, b) for a, b in done if hour % r[0] and a < d[0]} | {(a, b + 1) for a, b in done if hour % r[1] and b < d[1]}
        return hour
# == maximize-cyclic-partition-score
class Solution:
    def maximumScore(self, nums, k):
        k = min(k, len(nums) // 2)
        best = 0
        for start in range(len(nums)):
            free, long, short = [0] * (k + 1), [-inf] * (k + 1), [-inf] * (k + 1)
            for x in nums[start:] + nums[:start]:
                for j in range(k, 0, -1):
                    free[j] = max(free[j], long[j] + x, short[j] - x)
                    long[j] = max(long[j], free[j - 1] - x)
                    short[j] = max(short[j], free[j - 1] + x)
            best = max(best, *free)
        return best
# -- simple
class Solution:
    def maximumScore(self, nums, k):
        n = len(nums)
        assert n <= 11
        best = 0
        for size in range(1, k + 1):
            for cuts in combinations(range(n), size):
                ends = cuts[1:] + (cuts[0] + n,)
                parts = [[nums[i % n] for i in range(a, b)] for a, b in zip(cuts, ends)]
                best = max(best, sum(max(part) - min(part) for part in parts))
        return best
# == lexicographically-smallest-negated-permutation-that-sums-to-target
class Solution:
    def lexSmallestNegatedPerm(self, n, target):
        total = n * (n + 1) // 2
        if abs(target) > total or (total - target) % 2:
            return []
        left, negative, positive = (total - target) // 2, [], []
        for x in range(n, 0, -1):
            if x <= left:
                left -= x
                negative.append(-x)
            else:
                positive.append(x)
        return negative + positive[::-1]
# -- simple
class Solution:
    def lexSmallestNegatedPerm(self, n, target):
        assert n <= 7
        return min((list(p) for signs in itertools.product((1, -1), repeat=n) if sum(s * x for s, x in zip(signs, range(1, n + 1))) == target
                    for p in [sorted(s * x for s, x in zip(signs, range(1, n + 1)))]), default=[])
