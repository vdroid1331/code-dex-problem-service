class Solution {
    public int findPattern(InfiniteStream infiniteStream, int[] pattern) {
        // Rolling hashes of the pattern and of the last bits
        long mod = (1L << 31) - 1, base = 911382323 % mod, power = 1, goal = 0, now = 0;
        int n = pattern.length;
        for (int bit : pattern) {
            goal = (goal * base + bit + 1) % mod;
            power = power * base % mod;
        }
        int[] last = new int[n];
        for (int i = 0;; i++) {
            int bit = infiniteStream.next() + 1;
            now = ((now * base + bit - last[i % n] * power) % mod + mod) % mod;
            last[i % n] = bit;
            if (i >= n - 1 && now == goal) return i - n + 1;
        }
    }
}
