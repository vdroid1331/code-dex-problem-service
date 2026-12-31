# == alternating-groups-iii
# -- simple
class Solution:
    def numberOfAlternatingGroups(self, colors, queries):
        n, answer = len(colors), []
        for kind, *rest in queries:
            if kind == 1:
                answer.append(sum(all(colors[(i + j) % n] != colors[(i + j + 1) % n] for j in range(rest[0] - 1)) for i in range(n)))
            else:
                colors[rest[0]] = rest[1]
        return answer
# == maximum-area-rectangle-with-point-constraints-ii
# -- simple
class Solution:
    def maxRectangleArea(self, xCoord, yCoord):
        points = set(zip(xCoord, yCoord))
        best = -1
        for (a, b), (c, d) in combinations(points, 2):
            left, right, low, high = min(a, c), max(a, c), min(b, d), max(b, d)
            corners = {(x, y) for x in (left, right) for y in (low, high)}
            if len(corners) == 4 and {(x, y) for x, y in points if left <= x <= right and low <= y <= high} == corners:
                best = max(best, (right - left) * (high - low))
        return best
# == permutations-iv
# -- simple
class Solution:
    def permute(self, n, k):
        assert n <= 8
        found = [p for p in permutations(range(1, n + 1)) if all((a + b) % 2 for a, b in zip(p, p[1:]))]
        return list(found[k - 1]) if k <= len(found) else []
# == merge-operations-for-minimum-travel-time
# -- simple
class Solution:
    def minTravelTime(self, l, n, k, position, time):
        if k == 0:
            return sum((b - a) * t for a, b, t in zip(position, position[1:], time))
        best = inf
        for i in range(1, n - 1):
            merged = time[:i] + [time[i] + time[i + 1]] + time[i + 2:]
            best = min(best, self.minTravelTime(l, n - 1, k - 1, position[:i] + position[i + 1:], merged))
        return best
# == maximum-subarray-sum-after-at-most-k-swaps
# -- simple
class Solution:
    def maxSum(self, nums, k):
        assert len(nums) <= 7
        seen = now = {tuple(nums)}
        for _ in range(k):
            later = set()
            for items in now:
                for i, j in combinations(range(len(items)), 2):
                    other = list(items)
                    other[i], other[j] = other[j], other[i]
                    later.add(tuple(other))
            now = later - seen
            seen = seen | later
        return max(sum(items[i:j]) for items in seen for i in range(len(items)) for j in range(i + 1, len(items) + 1))
