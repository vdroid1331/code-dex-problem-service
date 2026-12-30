class LFUCache {
    constructor(capacity) {
        this.capacity = capacity;
        this.items = new Map(); // in the order of their last use
    }

    use(key, value) {
        const count = (this.items.get(key)?.count ?? 0) + 1;
        this.items.delete(key);
        this.items.set(key, { value, count });
    }

    get(key) {
        if (!this.items.has(key)) return -1;
        const { value } = this.items.get(key);
        this.use(key, value);
        return value;
    }

    put(key, value) {
        if (!this.items.has(key) && this.items.size === this.capacity) {
            let least = null;
            for (const [other, { count }] of this.items) if (least === null || count < this.items.get(least).count) least = other;
            this.items.delete(least);
        }
        this.use(key, value);
    }
}
