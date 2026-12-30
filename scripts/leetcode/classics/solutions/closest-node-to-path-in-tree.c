static int parent[1000], depth[1000];

static int meet(int a, int b) {
    while (a != b) {
        if (depth[a] >= depth[b]) a = parent[a];
        else b = parent[b];
    }
    return a;
}

int* closestNode(int n, int** edges, int edgesSize, int* edgesColSize, int** query, int querySize, int* queryColSize, int* returnSize) {
    int* order = malloc(n * sizeof(int));
    int count = 1;
    order[0] = 0;
    parent[0] = -1;
    for (int i = 0; i < count; i++) {
        for (int j = 0; j < edgesSize; j++) {
            int a = edges[j][0], b = edges[j][1];
            int next = a == order[i] ? b : b == order[i] ? a : -1;
            if (next < 0 || next == parent[order[i]]) continue;
            parent[next] = order[i];
            depth[next] = depth[order[i]] + 1;
            order[count++] = next;
        }
    }
    int* answer = malloc(querySize * sizeof(int));
    for (int i = 0; i < querySize; i++) {
        // The deepest place where two of the three ways to the root meet
        int places[3] = {meet(query[i][0], query[i][1]), meet(query[i][0], query[i][2]), meet(query[i][1], query[i][2])};
        answer[i] = places[0];
        for (int j = 1; j < 3; j++) if (depth[places[j]] > depth[answer[i]]) answer[i] = places[j];
    }
    *returnSize = querySize;
    return answer;
}
