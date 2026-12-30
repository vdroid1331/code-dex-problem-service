typedef struct {
    int first, last;
    int times[10000];
} RecentCounter;

RecentCounter* recentCounterCreate(void) { return calloc(1, sizeof(RecentCounter)); }

int recentCounterPing(RecentCounter* obj, int t) {
    obj->times[obj->last++] = t;
    while (obj->times[obj->first] < t - 3000) obj->first++;
    return obj->last - obj->first;
}

void recentCounterFree(RecentCounter* obj) { free(obj); }
