enum { SIZE = 1001 };
static int costs[SIZE * SIZE], best[SIZE * SIZE], goal = -1;
static const int steps[] = {-SIZE, 1, SIZE, -1};
static const char names[] = "URDL";
static void explore(struct GridMaster* master, int at) {
    if (gridMasterIsTarget(master)) goal = at;
    for (int k = 0; k < 4; k++) {
        int next = at + steps[k];
        if (costs[next] || !gridMasterCanMove(master, names[k])) continue;
        costs[next] = (gridMasterMove(master, names[k]), 1);
        explore(master, next);
        gridMasterMove(master, names[(k + 2) % 4]);
    }
}
int findShortestPath(struct GridMaster* master) {
    int start = SIZE * SIZE / 2;
    costs[start] = 1;
    explore(master, start);
    if (goal < 0) return -1;
    memset(best, 1, sizeof(best));
    best[start] = 0;
    for (bool changed = true; changed;) {
        changed = false;
        for (int turn = 0; turn < 2; turn++) for (int i = SIZE; i < SIZE * (SIZE - 1); i++) {
            int at = turn ? SIZE * SIZE - 1 - i : i;
            if (costs[at]) for (int k = 0; k < 4; k++) if (best[at + steps[k]] + costs[at] < best[at]) {
                best[at] = best[at + steps[k]] + costs[at];
                changed = true;
            }
        }
    }
    return best[goal];
}
