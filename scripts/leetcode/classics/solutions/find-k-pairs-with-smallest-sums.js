function kSmallestPairs(nums1, nums2, k) {
    // The pair at i, j has (i + 1) * (j + 1) - 1 others that are not larger
    const pairs = [];
    for (let i = 0; i < nums1.length && i < k; i++) {
        for (let j = 0; j < nums2.length && (i + 1) * (j + 1) <= k; j++) pairs.push([nums1[i], nums2[j]]);
    }
    return pairs.sort((a, b) => a[0] + a[1] - b[0] - b[1]).slice(0, k);
}
