from bisect import insort


class Solution:
    def powerUpdate(self, nums, p, queries):
        nums = sorted(nums)
        results = []
        for value, k in queries:
            insort(nums, value)
            p = pow(p, nums[-k], 10**9 + 7)
            results.append(p)
        return results
