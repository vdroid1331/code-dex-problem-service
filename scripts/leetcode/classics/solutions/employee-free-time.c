static int compare(const void* a, const void* b) {
    int x = ((const struct Interval*)a)->start, y = ((const struct Interval*)b)->start;
    return (x > y) - (x < y);
}

struct Interval* employeeFreeTime(struct Interval** schedule, int scheduleSize, int* scheduleColSize, int* returnSize) {
    int count = 0;
    for (int i = 0; i < scheduleSize; i++) count += scheduleColSize[i];
    struct Interval* all = malloc(count * sizeof(*all));
    count = 0;
    for (int i = 0; i < scheduleSize; i++) for (int j = 0; j < scheduleColSize[i]; j++) all[count++] = schedule[i][j];
    qsort(all, count, sizeof(*all), compare);
    struct Interval* answer = malloc(count * sizeof(*answer));
    *returnSize = 0;
    int end = all[0].end;
    for (int i = 1; i < count; i++) {
        if (all[i].start > end) answer[(*returnSize)++] = (struct Interval){end, all[i].start};
        if (all[i].end > end) end = all[i].end;
    }
    return answer;
}
