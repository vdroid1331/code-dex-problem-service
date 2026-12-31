class Solution {
public:
    int findPattern(InfiniteStream* infiniteStream, vector<int>& pattern) {
        int n = pattern.size();
        vector<int> back(n);
        for (int i = 1, same = 0; i < n; i++) {
            while (same && pattern[i] != pattern[same]) same = back[same - 1];
            back[i] = same += pattern[i] == pattern[same];
        }
        for (int i = 0, same = 0;; i++) {
            int bit = infiniteStream->next();
            while (same && bit != pattern[same]) same = back[same - 1];
            same += bit == pattern[same];
            if (same == n) return i - n + 1;
        }
    }
};
