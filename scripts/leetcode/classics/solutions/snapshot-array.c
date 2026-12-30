typedef struct {
    int snaps, size;
    int indexes[50000], values[50000], at[50000]; // every set, and before which snap it was
} SnapshotArray;

SnapshotArray* snapshotArrayCreate(int length) { return calloc(1, sizeof(SnapshotArray)); }

void snapshotArraySet(SnapshotArray* obj, int index, int val) {
    obj->indexes[obj->size] = index;
    obj->values[obj->size] = val;
    obj->at[obj->size++] = obj->snaps;
}

int snapshotArraySnap(SnapshotArray* obj) { return obj->snaps++; }

int snapshotArrayGet(SnapshotArray* obj, int index, int snap_id) {
    for (int i = obj->size - 1; i >= 0; i--) if (obj->indexes[i] == index && obj->at[i] <= snap_id) return obj->values[i];
    return 0;
}

void snapshotArrayFree(SnapshotArray* obj) { free(obj); }
