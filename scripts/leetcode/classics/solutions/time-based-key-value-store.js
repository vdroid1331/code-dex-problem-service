class TimeMap {
    constructor() { this.entries = new Map(); }

    set(key, value, timestamp) {
        if (!this.entries.has(key)) this.entries.set(key, []);
        this.entries.get(key).push([timestamp, value]);
    }

    get(key, timestamp) {
        const entries = this.entries.get(key) ?? [];
        let [low, high] = [0, entries.length];
        while (low < high) {
            const middle = (low + high) >> 1;
            if (entries[middle][0] <= timestamp) low = middle + 1;
            else high = middle;
        }
        return low === 0 ? "" : entries[low - 1][1];
    }
}
