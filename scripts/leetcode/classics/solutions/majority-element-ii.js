function majorityElement(nums) {
    const counts = new Map();
    for (const num of nums) counts.set(num, (counts.get(num) ?? 0) + 1);
    return [...counts].filter(([, count]) => count > nums.length / 3).map(([num]) => num);
}
