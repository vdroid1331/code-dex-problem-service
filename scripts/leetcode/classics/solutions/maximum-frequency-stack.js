class FreqStack {
    constructor() {
        this.counts = new Map();
        this.levels = []; // levels[n] has the items that came for the n-th time
    }

    push(val) {
        const count = this.counts.get(val) ?? 0;
        this.counts.set(val, count + 1);
        (this.levels[count] ??= []).push(val);
    }

    pop() {
        const val = this.levels.at(-1).pop();
        this.counts.set(val, this.counts.get(val) - 1);
        if (this.levels.at(-1).length === 0) this.levels.pop();
        return val;
    }
}
