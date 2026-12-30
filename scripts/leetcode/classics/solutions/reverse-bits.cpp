class Solution {
public:
    int reverseBits(int n) {
        int answer = 0;
        for (int i = 0; i < 31; i++) if (n >> i & 1) answer |= 1 << (31 - i);
        return answer;
    }
};
