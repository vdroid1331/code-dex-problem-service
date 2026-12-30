class MedianFinder {
    constructor() { this.items = []; }

    addNum(num) {
        let [low, high] = [0, this.items.length];
        while (low < high) {
            const middle = (low + high) >> 1;
            if (this.items[middle] < num) low = middle + 1;
            else high = middle;
        }
        this.items.splice(low, 0, num);
    }

    findMedian() {
        const half = this.items.length >> 1;
        return this.items.length % 2 ? this.items[half] : (this.items[half - 1] + this.items[half]) / 2;
    }
}
