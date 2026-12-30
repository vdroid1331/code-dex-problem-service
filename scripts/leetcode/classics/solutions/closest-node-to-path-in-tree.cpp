class Solution {
public:
    vector<int> closestNode(int n, vector<vector<int>>& edges, vector<vector<int>>& query) {
        vector<vector<int>> near(n);
        for (auto& edge : edges) {
            near[edge[0]].push_back(edge[1]);
            near[edge[1]].push_back(edge[0]);
        }
        vector<int> parent(n, -1), depth(n), order{0};
        for (int i = 0; i < (int)order.size(); i++) {
            for (int next : near[order[i]]) {
                if (next == parent[order[i]]) continue;
                parent[next] = order[i];
                depth[next] = depth[order[i]] + 1;
                order.push_back(next);
            }
        }
        auto meet = [&](int a, int b) {
            while (a != b) (depth[a] >= depth[b] ? a = parent[a] : b = parent[b]);
            return a;
        };
        vector<int> answer;
        for (auto& item : query) {
            // The deepest place where two of the three ways to the root meet
            int best = meet(item[0], item[1]);
            for (int other : {meet(item[0], item[2]), meet(item[1], item[2])}) if (depth[other] > depth[best]) best = other;
            answer.push_back(best);
        }
        return answer;
    }
};
