function topKFrequent(nums, k) {
    const counts = new Map();
    for (const num of nums) counts.set(num, (counts.get(num) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, k).map(([num]) => num);
}
